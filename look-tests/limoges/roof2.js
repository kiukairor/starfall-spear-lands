// The roof of the tower in Tokyo, built again for the new look (look2.js, place 'roof'). Nothing here runs with the old look.
// Three parts, all called from roof.js:
//   city2()  the town around the tower, in layers: low roofs close by, a ring of towers that stand higher than our roof, a middle town, a far skyline, lights to the horizon.
//            Every surface makes its own haze (no haze pass: the haze of post.js fills everything below the roof with one colour).
//   roof2()  what stands on the roof, built into the same shapes as the old things (no new draw calls): machines, a duct, a tank, a cable tray, a mast, a wind sock, a hatch. A new wet floor.
//   live2()  the lights on the white machine, and what moves.
// The house fronts with rooms behind the windows, the signs, the red lamps and the streets are copied from tokyo-night.js (our own code) and changed. No real name, no brand: plain words only.
import * as T from './lib/three.module.min.js';
import { V, clamp, mix, smooth, noise, Build, canvas, pic, rng } from './kit.js';
import { NOISE } from './skins.js';
import { floor } from './floor.js';
import { DEEP, BLOCK, ROAD } from './tokyo-night.js';
export const FAR2 = 2300;
// the iron tower stands here (roof.js). Nothing tall may stand between it and the roof
const IRON = [128, 176];
// ---- the air. One function for everything that stands in the town: far things go into the colour of the night, and low things into the glow of the streets
const AIR = { uFog: { value: new T.Vector4(1 / 640, 38, 1.3, 1) }, uHzA: { value: new T.Color(.026, .031, .050) }, uHzB: { value: new T.Color(.105, .072, .056) }, t: { value: 0 } };
const HAZE = `uniform vec4 uFog; uniform vec3 uHzA,uHzB;
vec3 haze2(vec3 c,vec3 w){ float d=length(w-cameraPosition), low=exp(-max(w.y-(${DEEP}.),0.)/uFog.y); float f=1.-exp(-d*uFog.x*(1.+uFog.z*low)); return mix(c,mix(uHzA,uHzB,clamp(low*uFog.w,0.,1.)),clamp(f,0.,.97)); }`;
// ---- a house front with rooms behind the glass. aK: kind (0 flats, 1 offices, 2 offices with bands of glass, 3 old concrete, 4 a tower of glass), crown (0..1), a number of its own, how many rooms are lit
const front2 = () => new T.ShaderMaterial({ uniforms: AIR,
  vertexShader: `attribute vec4 aK; varying vec3 vL,vN,vC,vW,vS; varying float vR; varying vec4 vK;
  void main(){ mat3 M=mat3(instanceMatrix); vec3 s=vec3(length(M[0]),length(M[1]),length(M[2])); mat3 Q=mat3(M[0]/s.x,M[1]/s.y,M[2]/s.z); vS=s; vL=position*s; vN=normal; vK=aK; vec3 o=instanceMatrix[3].xyz; vR=fract(sin(dot(o.xz,vec2(12.98,78.23)))*4375.85+aK.z);
    vec4 w=modelMatrix*instanceMatrix*vec4(position,1.); vW=w.xyz; vC=transpose(Q)*(cameraPosition-(modelMatrix*vec4(o,1.)).xyz); gl_Position=projectionMatrix*viewMatrix*w; }`,
  fragmentShader: `varying vec3 vL,vN,vC,vW,vS; varying float vR; varying vec4 vK; uniform float t; ${NOISE} ${HAZE}
  vec3 crownC(float s){ return s<.25?vec3(1.,.82,.55):s<.5?vec3(.35,.85,1.):s<.75?vec3(1.,.28,.55):vec3(.95,.95,1.); }
  void main(){ vec3 d=normalize(vL-vC); float up=vL.y+vS.y*.5; vec3 col; float low=exp(-max(vW.y+64.,0.)/19.); float pick=floor(vK.x+.5); vec3 cc=crownC(fract(vR*7.31));
    if(vN.y>.5){ float n=fb(vL.xz*.7+vR*30.); col=vec3(.030,.030,.040)*(.6+.9*n); float e=min(vS.x*.5-abs(vL.x),vS.z*.5-abs(vL.z)); col=mix(col,vec3(.070,.068,.085),smoothstep(.55,.45,e));
      // machines and light on a flat roof: boxes in rows, one lamp, and the light of the crown on the rim
      vec2 g=vL.xz/3.1, gi=floor(g), gf=fract(g); float bx=step(.62,h21(gi+vR*9.))*step(1.8,e); vec2 bb=abs(gf-.5); float box=bx*step(max(bb.x,bb.y),.30); col=mix(col,vec3(.052,.054,.062)*(1.+.8*step(bb.y,.05)),box); col*=1.-.45*bx*smoothstep(.30,.44,max(bb.x,bb.y))*step(max(bb.x,bb.y),.44);
      float lamp=step(.93,h21(gi*1.7+vR*3.))*smoothstep(.16,.0,length(gf-.5)); col+=vec3(1.,.70,.40)*lamp*1.6; col+=cc*vK.y*.55*smoothstep(1.4,.2,e); }
    else { bool side=abs(vN.x)>.5; float u=(side?vL.z*sign(vN.x)*-1.:vL.x*sign(vN.z))+(side?vS.z:vS.x)*.5, wid=side?vS.z:vS.x; float ch=pick<1.?3.1:pick>3.5?3.9:3.7; float cw=wid/max(1.,floor(wid/(pick<1.?3.4:pick<2.?2.7:pick<3.?6.5:pick<4.?2.6:1.9))); vec2 id=floor(vec2(u/cw,up/ch)), f=fract(vec2(u/cw,up/ch)); float seed=vR*71.+(side?13.:0.)+(vN.x+vN.z>0.?5.:0.);
      vec2 mg=pick<1.?vec2(.13,.24):pick<2.?vec2(.05,.17):pick<3.?vec2(.018,.15):pick<4.?vec2(.20,.26):vec2(.035,.085); vec2 aa=vec2(fwidth(u)/cw,fwidth(up)/ch); vec2 wn=smoothstep(mg-aa,mg+aa,f)*smoothstep(mg-aa,mg+aa,1.-f); float win=wn.x*wn.y*step(ch*1.3,up)*step(up,vS.y-1.2);
      // the wall
      vec3 base=pick<1.?vec3(.105,.095,.095):pick<2.?vec3(.045,.052,.070):pick<3.?vec3(.030,.036,.052):pick<4.?vec3(.120,.108,.100):vec3(.020,.026,.038); float gr=fb(vec2(u*.35,up*.12)+seed), run=fb(vec2(u*2.2,up*.18)+seed); base*=.55+.8*gr; base*=1.-.35*smoothstep(.5,.75,run);
      vec3 wall=base*(vec3(.13,.14,.24)+vec3(1.5,.80,.62)*low+vec3(.10,.10,.14)*(.5+.5*vN.z)); if(pick<1.) wall*=.75+.35*step(.90,f.y);
      // what is behind the glass
      vec3 room=vec3(0.); float fl=h21(vec2(id.y,seed)), ce=h21(id+seed), off=step((pick<1.?.24:.27)*vK.w,ce), whole=step(1.-.10*vK.w,fl)*step(.5,pick); float lit=max(1.-off,whole*step(.2,ce)); lit*=.35+.65*h21(id*1.7+seed); float far_=smoothstep(.14,.40,max(aa.x,aa.y)); lit=mix(lit,(pick<1.?.16:.22)*vK.w+.10*whole,far_); win=mix(win,wn.y*step(ch*1.3,up)*step(up,vS.y-1.2)*(1.-2.*mg.x),far_);
      vec3 tone=mix(vec3(1.,.66,.34),vec3(.80,.92,1.),step(.62,h21(vec2(fl,seed)))*(pick<1.?.25:1.)); tone=mix(tone,vec3(1.,.40,.62),step(.965,ce)); if(pick>3.5) tone=mix(tone,vec3(.86,.95,1.),.6);
      float detail=1.-smoothstep(.25,.7,max(aa.x,aa.y)); if(win>.01&&detail>.01){ float D=pick<1.?3.6:5.5; vec3 rd=side?vec3(d.z*sign(vN.x)*-1.,d.y,-d.x*sign(vN.x)):vec3(d.x*sign(vN.z),d.y,-d.z*sign(vN.z)); vec3 ro=vec3(f.x*cw,f.y*ch,0.); float tx=((rd.x>0.?cw:0.)-ro.x)/(abs(rd.x)<1e-4?1e-4:rd.x), ty=((rd.y>0.?ch:0.)-ro.y)/(abs(rd.y)<1e-4?1e-4:rd.y), tz=D/max(rd.z,1e-3); float tt=min(tx,min(ty,tz)); vec3 h=ro+rd*tt; float fall=1.-.55*h.z/D; vec3 c=vec3(.62,.58,.52);
          if(tt==ty) c=rd.y>0.?vec3(.75)+3.2*smoothstep(.16,.10,abs(fract(h.z/1.8)-.5))*smoothstep(.42,.36,abs(h.x/cw-.5)):vec3(.24,.20,.17); else if(tt==tz){ float s1=h21(id*2.3+seed); c*=.8+.3*step(.5,s1); float shelf=step(h.y,1.1+1.1*h21(vec2(floor(h.x*1.4),ce*50.))); c=mix(c,vec3(.16,.13,.12)+.25*vec3(h21(floor(h.xy*vec2(5.,3.))+ce),h21(floor(h.xy*vec2(5.,3.))+ce+3.),.3),shelf*step(.35,s1)); }
          float desk=step(h.y,.85)*step(.4,ce)*step(pick,3.5); c*=mix(1.,.38,desk*(tt==ty?0.:1.)); float pn=h21(id*5.1+seed); vec2 pq=vec2(f.x*cw-cw*(.3+.4*pn),f.y*ch-1.45); if(pn>.86) c*=1.-.92*max(smoothstep(.20,.16,length(pq-vec2(0.,.10))*1.3),smoothstep(.30,.24,abs(pq.x))*step(pq.y,-.08)); room=c*fall*tone*(pick<1.?.80:1.0); }
      room=mix(vec3(.42)*tone,room,detail); float cur=h21(id*7.7+seed); float cy=step(1.-f.y,mg.y+(1.-2.*mg.y)*cur*.8); if(cur>.45&&pick<3.5) room=mix(room,tone*vec3(.42,.38,.33)*(.75+.25*sin(up*46.))*(pick<1.?1.:.8),cy*.85); if(pick<1.&&cur<.25) room=tone*vec3(.55,.45,.36)*(.7+.3*sin(f.x*cw*34.));
      // glass gives back the sky: dark overhead, the glow of the town near the horizon
      float fr=pow(1.-abs(dot(d,vN)),4.); vec3 rfl=reflect(d,vN); vec3 sky=mix(vec3(.20,.105,.09),vec3(.040,.042,.075),smoothstep(-.05,.55,rfl.y))+vec3(.26,.14,.12)*low; vec3 glass=vec3(.010,.012,.020)+sky*(pick>3.5?.30+.7*fr:.18+.8*fr); col=mix(wall,glass+room*lit*1.25,win);
      // balconies for flats, ribs for offices, fins of steel for the glass tower
      if(pick<1.){ float b=step(f.y,.30)*step(.02,f.y); col=mix(col,wall*1.5*(.7+.3*step(.5,fract(u*5.))),b*.9*(1.-smoothstep(.2,.6,aa.y))); } else if(pick>1.5&&pick<2.5){ col+=vec3(.05,.05,.07)*smoothstep(.02,.0,abs(f.y-.08)); } else if(pick>3.5){ col=mix(col,vec3(.055,.060,.075)*(1.+2.*fr),smoothstep(.455-aa.x,.475,abs(f.x-.5))*step(ch*1.3,up)*(1.-smoothstep(.3,.8,aa.x))); }
      // a crown of light under the roof, and lines of light up the corners
      float top=vS.y-up, edge=min(u,wid-u); col+=cc*vK.y*(2.6*smoothstep(3.4,3.0,top)*smoothstep(.5,.9,top)+1.5*step(.55,vK.y)*smoothstep(.55,.25,edge)*step(ch*1.3,up)*(.75+.25*sin(up*.9)));
      // shops at the foot
      if(up<ch*1.3){ float s=h21(vec2(floor(u/5.),seed)); vec3 sc=mix(mix(vec3(1.,.55,.22),vec3(.4,.8,1.),step(.6,s)),vec3(1.,.25,.5),step(.85,s)); col=sc*(.7+1.6*smoothstep(3.6,3.0,up)*step(2.5,up))*(.5+.5*step(.06,fract(u/5.))); }
    }
    gl_FragColor=vec4(haze2(col,vW),1.); }` });
// a big screen on a wall: moving colour, a white shape, the grid of its lamps. No words, no pictures of anything
const screenM = () => new T.ShaderMaterial({ uniforms: AIR, side: T.DoubleSide,
  vertexShader: `attribute vec3 aS; varying vec2 vU; varying vec3 vW,vA; void main(){ vU=uv; vA=aS; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
  fragmentShader: `varying vec2 vU; varying vec3 vW,vA; uniform float t; ${NOISE} ${HAZE}
  vec3 pal(float k){ vec3 c=.5+.5*cos(6.2832*(k*.23+vec3(.0,.33,.62))); return c*c*(1.2-.4*c); }
  void main(){ float ph=floor(t*.11+vA.x*3.)+vA.x*7., fr=fract(t*.11+vA.x*3.); vec2 q=vU*vec2(vA.y,1.); float a=fb(q*1.3+vec2(t*.10,ph)); vec3 c=mix(pal(ph),pal(ph+1.7),smoothstep(.36,.64,a+.22*sin(q.x*3.+t*.5+ph)));
    vec2 o=vec2(vA.y*(.5+.30*sin(t*.23+ph)),.5+.18*cos(t*.31+ph*1.3)); float s=smoothstep(.30,.28,length(q-o)); float bar=step(.5,fract(ph*.5))*smoothstep(.02,.0,abs(fract(q.x*.8-t*.12)-.5)-.18); c=mix(c,vec3(1.,.96,.90),max(s,bar*.7)*.85);
    c*=smoothstep(0.,.06,fr)*smoothstep(1.,.96,fr); vec2 g=fract(vU*vec2(vA.y,1.)*vA.z); float px=fwidth(vU.y*vA.z); c*=mix(.55+.45*smoothstep(.08,.30,min(g.x,g.y)),.80,smoothstep(.25,.7,px)); vec2 e=min(vU,1.-vU)*vec2(vA.y,1.); c*=smoothstep(.0,.012,min(e.x,e.y));
    gl_FragColor=vec4(haze2(c*2.0,vW),1.); }` });
// ---- the town. o: { seed, own: [x, z, w, d, top] }
export function city2(scene, W, Q, o = {}) {
  const R = rng(o.seed || 77), L = [], AC = [], RED = [], SIGN = [], SCR = [], PTS = [], add = e => { e.frustumCulled = false; e.castShadow = e.receiveShadow = false; scene.add(e); W.soft.push(e); return e; };
  const put = (x, z, w, d, top, kind, crown = 0, lit = 1) => { L.push([x, z, w, d, top, kind, crown, R(), lit]); return L.length - 1; };
  // machines on a roof, and red lamps on what is tall
  const dress = (x, z, w, d, top, r) => { if (r < 420) { const n = Math.min(4, w * d / 90 | 0); for (let i = 0; i < n; i++) { const a = 1.6 + R() * 3, b = 1.4 + R() * 2.4, h = 1 + R() * 2.4; AC.push([x + (R() - .5) * (w - a - 2), top + h / 2, z + (R() - .5) * (d - b - 2), a, h, b]); } } if (top > 14 && R() < .85) for (const [i, j] of [[-1, -1], [1, 1], [-1, 1], [1, -1]].slice(0, top > 70 ? 4 : 2)) RED.push([x + i * (w / 2 - .6), top + 1.2, z + j * (d / 2 - .6), R()]); };
  // a sign on the side of a house that looks at our roof: ry so that its front looks at the middle
  const toUs = (x, z, w, d, out = .75) => Math.abs(x) > Math.abs(z) ? [x - Math.sign(x) * (w / 2 + out), z, -Math.sign(x) * Math.PI / 2, d] : [x, z - Math.sign(z) * (d / 2 + out), z > 0 ? Math.PI : 0, w];
  const bear = (x, z) => Math.atan2(x, z), near = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b))), toIron = bear(...IRON);
  // the towers one sees first: block (i, j), top above our roof, kind, crown, and what hangs on them
  const HERO = { '1,3': [58, 4, 1, 'screen'], '4,1': [96, 4, .8], '3,-1': [34, 1, 0, 'sign'], '4,-2': [118, 4, 1], '2,-3': [52, 2, .7, 'screen'], '-1,-3': [26, 3, 0, 'sign'], '-3,-2': [84, 4, 1], '-3,0': [40, 1, .6, 'screen'], '-4,2': [108, 4, 1], '-2,3': [46, 2, .7, 'sign'], '-1,5': [92, 4, 1], '5,-4': [70, 2, .6], '-5,-3': [64, 1, .5], '1,-5': [88, 4, .9], '5,3': [52, 0, 0] };
  // two places where the towers stand close together, far away
  const CL = [[430, 210, 150, 230], [-380, -420, 170, 200], [-560, 330, 140, 160], [120, -760, 200, 180], [900, -300, 240, 210], [-250, 980, 260, 170]];
  const N = Math.ceil(FAR2 * .86 / BLOCK); for (let i = -N; i <= N; i++) for (let j = -N; j <= N; j++) {
    const cx = i * BLOCK, cz = j * BLOCK, r = Math.hypot(cx, cz), S = BLOCK - ROAD; if (r > FAR2 * .86 || !i && !j) continue;
    if (Math.hypot(cx - IRON[0], cz - IRON[1]) < 44) continue; const lane = near(bear(cx, cz), toIron) < .30 && r < 240;
    let cl = 0; for (const [x, z, s, h] of CL) cl = Math.max(cl, Math.exp(-((cx - x) ** 2 + (cz - z) ** 2) / (2 * s * s)) * h);
    if (r < 118) {
      // close by, under the way of the flight: nothing higher than our own roof
      for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) { const hx = S / 2, w = hx - 1.2 - R() * 2.5, d = hx - 1.2 - R() * 2.5, x = cx - S / 2 + hx * (a + .5), z = cz - S / 2 + hx * (b + .5), top = R() < .22 ? -5 - R() * 3 : -40 + R() * 30; put(x, z, w, d, top, R() * 4 | 0, 0, .9 + R() * .5); dress(x, z, w, d, top, r);
        if (R() < .8) { const s = R() < .5 ? 1 : -1, ax = R() < .5; SIGN.push([ax ? x + s * (w / 2 + .75) : x + (R() - .5) * w * .7, Math.min(top - 4, DEEP + 10 + R() * 22), ax ? z + (R() - .5) * d * .7 : z + s * (d / 2 + .75), ax ? 0 : Math.PI / 2, R() * 8 | 0, 5 + R() * 6]); }
        if (top > -16 && R() < .7) { const [sx, sz, ry] = toUs(x, z, w, d, -1.2); SIGN.push([sx, top + 2.4, sz, ry, 8 + (R() * 4 | 0), 6.5]); } }
    } else if (r < 270) {
      const H = HERO[i + ',' + j];
      if (H && !lane) { const w = S - 3 - R() * 4, d = S - 3 - R() * 4, top = H[0]; put(cx, cz, w, d, top, H[1], H[2], 1.1); dress(cx, cz, w, d, top, r); if (H[1] === 4 && R() < .7) { put(cx + (R() - .5) * 6, cz + (R() - .5) * 6, w * .55, d * .55, top + 9 + R() * 14, 4, H[2], 1); RED.push([cx, top + 26, cz, R()]); }
        const [sx, sz, ry, ww] = toUs(cx, cz, w, d, .5); if (H[3] === 'screen') { const sw = Math.min(ww - 5, 17 + R() * 5), sh = sw * (.5 + R() * .25), y = clamp(top - sh / 2 - 6 - R() * 10, 14, 80); SCR.push([sx, y, sz, ry, sw, sh, R()]); } else if (H[3] === 'sign') { SIGN.push([sx, top - 9, sz, ry, R() * 8 | 0, 15]); SIGN.push([cx, top + 3.4, cz, bear(-cx, -cz), 8 + (R() * 4 | 0), 12]); } else if (R() < .6) SIGN.push([cx, top + 3.6, cz, bear(-cx, -cz), 8 + (R() * 4 | 0), 11]);
      } else for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) { const hx = S / 2, w = hx - 1.2 - R() * 2.5, d = hx - 1.2 - R() * 2.5, x = cx - S / 2 + hx * (a + .5), z = cz - S / 2 + hx * (b + .5); let top = -36 + R() * R() * 44; if (lane) top = Math.min(top, -9 - R() * 14); put(x, z, w, d, top, R() * 4 | 0, R() < .15 ? .5 : 0, .8 + R() * .6); dress(x, z, w, d, top, r);
        if (R() < .55) { const [sx, sz, ry] = toUs(x, z, w, d); SIGN.push([sx, top - 5 - R() * 3, sz, ry, R() * 8 | 0, 7 + R() * 5]); } if (!lane && R() < .3) SIGN.push([x, top + 2.8, z, bear(-x, -z), 8 + (R() * 4 | 0), 8]); }
    } else if (r < 700) {
      const tall = cl * (.35 + .65 * R()), kind = tall > 60 ? (R() < .6 ? 4 : 2) : R() * 4 | 0, w = S - 2 - R() * 5, d = S - 2 - R() * 5, top = -42 + R() * R() * 58 + tall; put(cx + (R() - .5) * 3, cz + (R() - .5) * 3, w, d, top, kind, tall > 50 ? .5 + R() * .5 : R() < .1 ? .4 : 0, .7 + R() * .7); dress(cx, cz, w, d, top, r);
      if (tall > 90 && R() < .6) put(cx, cz, w * .5, d * .5, top + 12 + R() * 26, 4, 1, 1); if (top > -10 && R() < .35) SIGN.push([cx, top + 4, cz, bear(-cx, -cz), 8 + (R() * 4 | 0), 13 + R() * 8]);
      for (let k = 0; k < 3; k++) PTS.push([cx + (R() - .5) * BLOCK, DEEP + 2 + R() * 26, cz + (R() - .5) * BLOCK, R()]);
    } else if (!(i & 1) && !(j & 1)) {
      // far away one shape stands for four blocks
      const tall = cl * (.3 + .7 * R()), w = BLOCK * 2 - ROAD - R() * 20, d = BLOCK * 2 - ROAD - R() * 20, top = -46 + R() * R() * 46 + tall; put(cx + BLOCK / 2, cz + BLOCK / 2, w, d, top, tall > 70 ? 4 : 1 + (R() * 3 | 0), tall > 60 ? .8 : 0, .8); if (top > 30) RED.push([cx + BLOCK / 2, top + 1.5, cz + BLOCK / 2, R()]); if (tall > 110 && R() < .5) put(cx + BLOCK / 2, cz + BLOCK / 2, w * .4, d * .4, top + 20 + R() * 40, 4, 1, 1);
      for (let k = 0; k < 7; k++) PTS.push([cx + R() * BLOCK * 2, DEEP + 2 + R() * R() * 50, cz + R() * BLOCK * 2, R()]);
    }
  }
  if (o.own) L.push([...o.own, 2, 0, .37, .55]);
  const o3 = new T.Object3D(), m = front2();
  { const g = new T.BoxGeometry(1, 1, 1), k = new Float32Array(L.length * 4), e = new T.InstancedMesh(g, m, L.length); L.forEach(([x, z, w, d, top, kind, crown, sd, lit], i) => { o3.position.set(x, (top + DEEP) / 2, z); o3.scale.set(w, top - DEEP, d); o3.updateMatrix(); e.setMatrixAt(i, o3.matrix); k.set([kind, crown, sd, lit], i * 4); }); g.setAttribute('aK', new T.InstancedBufferAttribute(k, 4)); add(e); W.city2 = e; }
  // machines on the roofs: dark boxes, with the same air
  { const q = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), new T.ShaderMaterial({ uniforms: AIR, vertexShader: `varying vec3 vW,vN; void main(){ vN=normal; vec4 w=modelMatrix*instanceMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`, fragmentShader: `varying vec3 vW,vN; ${HAZE} void main(){ vec3 c=vec3(.040,.041,.055)*(.55+.45*vN.y+.25*abs(vN.x)); gl_FragColor=vec4(haze2(c,vW),1.); }` }), AC.length); AC.forEach(([x, y, z, a, h, b], i) => { o3.position.set(x, y, z); o3.scale.set(a, h, b); o3.updateMatrix(); q.setMatrixAt(i, o3.matrix); }); add(q); }
  // red lamps on every high corner, and the small lights of the far town: one cloud of points each
  const points = (P, col, size, blink) => { const g = new T.BufferGeometry(), p = [], s = []; for (const [x, y, z, a] of P) { p.push(x, y, z); s.push(a); } g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('s', new T.Float32BufferAttribute(s, 1));
    return add(new T.Points(g, new T.ShaderMaterial({ uniforms: AIR, transparent: true, depthWrite: false, blending: T.AdditiveBlending, vertexShader: `attribute float s; varying float k; varying vec3 vc; uniform float t; uniform vec4 uFog; void main(){ ${blink ? 'k=.35+.65*smoothstep(-.2,.6,sin(t*1.9+s*40.));' : 'k=.65+.35*sin(t*(1.+s*2.)+s*90.);'} vec4 q=modelViewMatrix*vec4(position,1.); k*=exp(-length(q.xyz)*uFog.x*${blink ? '.5' : '.9'}); ${blink ? 'vc=vec3(6.,.22,.10);' : 'vc=s<.55?vec3(1.,.66,.36):s<.80?vec3(.85,.93,1.):s<.92?vec3(1.,.30,.45):vec3(.35,.9,1.); vc*=1.6;'} gl_PointSize=clamp(${size}/-q.z,${blink ? '3.,16.' : '1.5,5.'}); gl_Position=projectionMatrix*q; }`, fragmentShader: 'varying float k; varying vec3 vc; void main(){ float d=length(gl_PointCoord-.5); float a=smoothstep(.5,.0,d); gl_FragColor=vec4(vc*k*a*a,1.); }' }))); };
  points(RED, 0, '900.', 1); points(PTS, 0, '700.', 0);
  // signs: eight that hang down a wall, four that stand on a roof. Plain words, no names of real shops
  { const c = canvas(2048, 1024, (g, w, h) => { const D = [['居酒屋', '#ff5a2a'], ['カラオケ', '#ff3f9a'], ['ホテル', '#58c8ff'], ['ラーメン', '#ffd23a'], ['喫茶店', '#ffb46a'], ['薬', '#5aff9a'], ['本と音楽', '#c08aff'], ['すし', '#fff0d8']], fnt = z => `800 ${z}px "Hiragino Sans","Yu Gothic","Noto Sans CJK JP","IPAGothic",sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
      D.forEach(([s, col], i) => { const x = i * 128; g.fillStyle = i % 3 ? '#140a14' : col; g.fillRect(x + 6, 6, 116, 1012); g.strokeStyle = col; g.lineWidth = 7; g.strokeRect(x + 12, 12, 104, 1000); [...s].forEach((q, k) => { g.shadowBlur = 22; g.shadowColor = col; g.fillStyle = i % 3 ? col : '#fff8ea'; const z = Math.min(100, 900 / s.length * .8); g.font = fnt(z); g.fillText(q, x + 64, 1024 * (k + .5) / s.length); g.shadowBlur = 0; }); });
      [['星タワー', '#ffd9a0'], ['東京の夜', '#58c8ff'], ['おでん', '#ff5a2a'], ['HOSHI', '#ff3f9a']].forEach(([s, col], i) => { const y = i * 256; g.shadowBlur = 26; g.shadowColor = g.fillStyle = col; g.font = fnt(150); g.fillText(s, 1536, y + 134, 980); g.shadowBlur = 0; }); });
    const mt = new T.ShaderMaterial({ uniforms: { ...AIR, map: { value: pic(c, { clamp: 1 }) } }, side: T.DoubleSide, vertexShader: `varying vec2 vU; varying vec3 vW; void main(){ vU=uv; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`, fragmentShader: `varying vec2 vU; varying vec3 vW; uniform sampler2D map; ${HAZE} void main(){ vec4 c=texture2D(map,vU); if(c.a<.05) discard; gl_FragColor=vec4(haze2(c.rgb*c.rgb*3.4,vW),1.); }` }), b = new Build();
    for (const [x, y, z, ry, k, h] of SIGN) { b.at(x, y, z, ry); const tall = k < 8, w = tall ? h * .125 : h * 1.6, hh = tall ? h : h * .42, u0 = tall ? k / 16 + .003 : .5, u1 = tall ? (k + 1) / 16 - .003 : 1, v0 = tall ? 0 : 1 - (k - 7) / 4, v1 = tall ? 1 : 1 - (k - 8) / 4; b.quad(b.v(-w / 2, -hh / 2, 0, 0, 0, 1, u0, v0), b.v(w / 2, -hh / 2, 0, 0, 0, 1, u1, v0), b.v(w / 2, hh / 2, 0, 0, 0, 1, u1, v1), b.v(-w / 2, hh / 2, 0, 0, 0, 1, u0, v1)); } add(b.mesh(mt)); }
  // the big screens, one shape for all
  if (SCR.length) { const p = [], u = [], a = [], ix = [], q = new T.Quaternion(), e = new T.Euler(), v = V(); SCR.forEach(([x, y, z, ry, w, h, s], n) => { q.setFromEuler(e.set(0, ry, 0)); for (const [i, j] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { v.set((i - .5) * w, (j - .5) * h, 0).applyQuaternion(q); p.push(x + v.x, y + v.y, z + v.z); u.push(i, j); a.push(s, w / h, Math.round(h * 3.2)); } ix.push(n * 4, n * 4 + 1, n * 4 + 2, n * 4, n * 4 + 2, n * 4 + 3); });
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); g.setAttribute('aS', new T.Float32BufferAttribute(a, 3)); g.setIndex(ix); add(new T.Mesh(g, screenM())); W.screens = SCR; }
  // the streets: lamps, wet light, cars that never stop. Far away the single lamps become one glow
  { const g = new T.PlaneGeometry(FAR2 * 2.6, FAR2 * 2.6).rotateX(-Math.PI / 2); const q = add(new T.Mesh(g, new T.ShaderMaterial({ uniforms: AIR, vertexShader: 'varying vec3 p; void main(){ p=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }', fragmentShader: `varying vec3 p; uniform float t; ${NOISE} ${HAZE}
    vec3 way(vec2 q,float k,float det){ float x=q.x-(floor(q.x/${BLOCK}.)+.5)*${BLOCK}.; float in_=smoothstep(${(ROAD / 2).toFixed(1)},${(ROAD / 2 - 1).toFixed(1)},abs(x)); float ln=floor(q.x/${BLOCK}.); vec3 c0=vec3(.050,.042,.055)*in_; float lamp=exp(-pow(length(vec2(abs(x)-6.,mod(q.y,23.)-11.5))/4.2,2.)); c0+=vec3(1.,.62,.30)*mix(.16,lamp*.75,det)*in_; float dr=sign(x), la=floor(abs(x)/2.6); float v=(7.+3.*h21(vec2(ln,la*dr)+k))*dr, s=q.y+t*v; float cell=floor(s/11.), a=h21(vec2(cell,ln*7.+la*dr+k)); float dx=abs(x)-(la+.5)*2.6; vec2 h=vec2(abs(dx)-.62,mod(s,11.)-5.5); float dot_=exp(-dot(h,h)*5.)+.22*exp(-(h.x*h.x*1.2+pow(h.y+2.4,2.)*.16)); c0+=det*step(la,1.5)*step(.42,a)*dot_*(dr>0.?vec3(5.,4.6,3.8):vec3(5.,.35,.16)); c0+=(1.-det)*in_*vec3(.50,.30,.20)*.5; return c0*in_; }
    void main(){ float d=length(p-cameraPosition), det=1.-smoothstep(260.,620.,d); vec3 c=vec3(.010,.009,.016); c+=way(p.xz,0.,det)+way(p.zx,41.,det); c*=.8+.5*fb(p.xz*.4); gl_FragColor=vec4(haze2(c,p),1.); }` }))); q.position.y = DEEP; }
  W.up.push(t => { AIR.t.value = t; }); return m; }
// ---- the wet floor of the roof: the same slabs, lines and letter as before, with much more water on it. Big puddles that are real mirrors, damp rims, dry islands
const FLOOR2 = `float n=fq(w*.9), f=fq(w*6.), g=nq(w*95.), g2=nq(w*31.); vec2 q=w-vec2(0.,1.6); float d=length(q), pad=smoothstep(8.32,8.28,d); vec2 pv=(.31-abs(fract(w/.62)-.5)*.62); float ed=min(pv.x,pv.y), j=1.-smoothstep(.004,.010,ed), r=hq(floor(w/.62)); vec3 c1=vec3(.128,.124,.122)*(.62+.55*r)*(.66+.68*n)*(.82+.30*g); c1=mix(c1,mix(vec3(.018,.017,.016),vec3(.030,.045,.014),smoothstep(.5,.65,nq(w*1.7))),j*.9);
  vec3 c2=vec3(.118,.122,.132)*(.62+.7*n)*(.84+.26*g)*(.9+.2*g2); float jo=max(smoothstep(.016,.004,abs(fract(w.x/3.25)-.5)*3.25),smoothstep(.016,.004,abs(fract(w.y/3.25)-.5)*3.25)); c2*=1.-.62*jo; float cw=.003+.007*nq(w*3.), cr=smoothstep(cw,cw*.3,abs(fq(w*.55+15.)+(nq(w*17.)-.5)*.02-.5)); c2*=1.-.6*cr; al=mix(c1,c2,pad); float rim=smoothstep(.10,.07,abs(d-8.30)); al=mix(al,vec3(.13,.13,.135)*(.7+.5*f),rim);
  float wear=smoothstep(.30,.52,f*.7+n*.35)*(.65+.35*g); float ln=smoothstep(.16,.145,abs(d-6.4)); vec2 a=abs(q.yx); float hh=max(step(abs(a.x-1.35),.24)*step(a.y,2.1),step(a.x,1.35)*step(a.y,.24)); float y2=smoothstep(.085,.075,abs(d-7.75)); al=mix(al,vec3(.56,.55,.51)*(.7+.4*f),max(ln,hh)*wear*.9); al=mix(al,vec3(.50,.30,.02)*(.7+.4*f),y2*wear*.85); float rub=smoothstep(.12,.0,abs(abs(q.x*.41+q.y*.91)-1.1+.10*sin(q.x*.8)))*smoothstep(6.,2.,d); al*=1.-.35*rub*f*1.6;
  float ox=smoothstep(.62,.74,fq(w*.38+vec2(8.,1.))); al*=1.-.35*ox;
  float hgt=fq(w*.30+4.)*.72+fq(w*.95+11.)*.28+.04*j*(1.-pad)+.025*jo-.05*smoothstep(11.5,13.,max(abs(w.x),abs(w.y))); float wet=smoothstep(.455,.42,hgt), damp=smoothstep(.56,.46,hgt);
  al*=mix(1.,.62,damp); al*=1.-.55*wet; al=mix(al,al*vec3(.86,.80,.70)+vec3(.006,.005,.003),smoothstep(.42,.455,hgt)*wet*.6);
  fR=mix(mix(.52+.3*f,.20+.16*f,damp),.012,wet); fN=(vec2(nq(w*4.),nq(w*4.+9.))-.5)*mix(.03,.0025,wet)+(vec2(g,nq(w*95.+7.))-.5)*.10*(1.-wet)*(1.-.5*damp)+(vec2(r,hq(floor(w/.62)+5.))-.5)*.035*(1.-pad)*(1.-.85*wet);`;
// ---- what stands on the roof. Called before K.done(), so everything goes into the shapes that exist
export function roof2(K, scene, W, Q) {
  const { B, S } = K, R = rng(2027), ir = B.iron, pt = B.paint, rm = B.room, lg = B.lampglass, E = 13, RUST = [[.30, .13, .06], [.24, .11, .06], [.36, .18, .08]], GAL = [.40, .42, .44], solid = (x, z, r) => W.solid.push([x, z, r]);
  const ringP = (r, y, z, n = 18) => Array.from({ length: n + 1 }, (_, i) => { const a = i / n * 6.28319; return V(Math.cos(a) * r, y + Math.sin(a) * r, z); });
  // the floor: the old one goes, the wet one comes
  { const old = W.ground; scene.remove(old); W.hide.splice(W.hide.indexOf(old), 1); old.geometry.dispose(); old.material.dispose(); scene.add(floor(S, W, -E, E, -E, E, FLOOR2, { max: 14, mix: .96 })); }
  // the railing: a second rail, rust where the posts stand in the wall, a flat cover of zinc on the wall with dents
  for (const s of [-1, 1]) { ir.color(.30, .27, .24).tube([V(-E, 1.12, s * E), V(E, 1.12, s * E)], .016, 6).tube([V(s * E, 1.12, -E), V(s * E, 1.12, E)], .016, 6);
    for (let q = -E; q <= E; q += 2.17) { ir.color(...RUST[R() * 3 | 0]).box(.10, .025, .10, q, .985, s * E, 1).box(.10, .025, .10, s * E, .985, q, 1); if (R() < .6) ir.color(...RUST[R() * 3 | 0]).box(.045, .10 + R() * .12, .045, R() < .5 ? q : s * E, 1.04, R() < .5 ? s * E : q, 1); } }
  // machines for cold air in a row at the north wall, on a frame, with pipes along the foot of the wall
  const cond = (x, z, ry, c) => { K.move(x, 0, z, ry, () => { ir.color(.13, .135, .14).box(1.08, .05, .52, 0, .24, 0, 1); for (const a of [-.46, .46]) for (const b of [-.2, .2]) ir.box(.05, .24, .05, a, .12, b, 1); pt.color(...c).box(1.0, 1.22, .42, 0, .88, 0, 1); pt.color(c[0] * .8, c[1] * .8, c[2] * .8).box(1.04, .04, .46, 0, 1.51, 0, 1);
      for (const y of [.58, 1.16]) { ir.color(.022, .022, .026).sheet(18, 1, (u, v) => { const a = u * 6.28319, r = mix(.02, .235, v); return [Math.cos(a) * r - .14, y + Math.sin(a) * r, .213]; }, 1, 1, true); ir.color(.30, .31, .32); for (const r of [.24, .16, .08]) ir.tube(ringP(r, y, .222).map(p => p.setX(p.x - .14)), .007, 4); ir.box(.48, .012, .012, -.14, y, .224, 1).box(.012, .48, .012, -.14, y, .224, 1); }
      ir.color(.08, .08, .085).box(.16, .9, .012, .36, .9, .214, 1); ir.color(...RUST[1]).box(.9, .02, .012, 0, .30, .214, 1); }); solid(x, z, .55); };
  [-8.3, -7.05, -5.8, -4.55].forEach((x, i) => cond(x, 12.28, Math.PI, [[.58, .59, .57], [.52, .53, .50], [.60, .60, .58], [.47, .48, .46]][i]));
  ir.color(.66, .66, .62).tube([V(-8.9, .10, 12.70), V(-2.6, .10, 12.70), V(-2.4, .10, 12.5), V(-2.4, .10, 11.9), V(-2.4, .42, 11.75)], .035, 7); ir.color(.05, .05, .055).tube([V(-8.9, .20, 12.74), V(-2.9, .20, 12.74), V(-2.75, .20, 12.5), V(-2.75, .12, 11.9), V(-2.55, .36, 11.72)], .022, 6); for (let x = -8.6; x < -2.8; x += 1.45) ir.color(.20, .20, .21).box(.04, .26, .12, x, .13, 12.72, 1);
  // a hatch with wired glass: light comes up from the stairs below
  K.move(-.9, 0, 11.75, 0, () => { rm.color(.27, .275, .29).box(1.9, .42, 1.25, 0, .21, 0); ir.color(.14, .145, .16).box(1.98, .05, 1.33, 0, .445, 0, 1); lg.color(.30, .21, .11).box(1.62, .012, .98, 0, .476, 0); ir.color(.10, .10, .11); for (let i = -2; i <= 2; i++) ir.box(.025, .02, 1.0, i * .32, .485, 0, 1); ir.box(1.64, .02, .025, 0, .485, 0, 1); }); solid(-.9, 11.75, .95);
  // a duct of sheet metal along the west wall, with a pipe that lets the warm air out
  { const x = -12.42, y = .62; ir.color(...GAL).box(.62, .50, 3.9, x, y, -1.45, 1); for (let z = -3.4; z <= .5; z += .975) { ir.color(.33, .35, .37).box(.68, .56, .035, x, y, z, 1); ir.color(.15, .155, .16).box(.05, .37, .05, x - .2, .185, z + .2, 1).box(.05, .37, .05, x + .22, .185, z + .2, 1); }
    ir.color(...GAL).box(.62, .5, .62, x, y, -3.72, 1); K.move(x, 0, -3.72, 0, () => { ir.color(.36, .38, .40).turn([[.24, .86], [.24, 2.55]], 16, 2, 2); ir.color(.28, .29, .31).turn([[.27, 1.5], [.27, 1.56]], 16, 1, 1).turn([[.001, 3.0], [.46, 2.74], [.46, 2.70], [.001, 2.72]], 18, 1, 1); for (let i = 0; i < 3; i++) { const a = i * 2.09; ir.tube([V(Math.sin(a) * .24, 2.5, Math.cos(a) * .24), V(Math.sin(a) * .40, 2.72, Math.cos(a) * .40)], .012, 4); } });
    ir.color(...RUST[0]).box(.63, .06, .5, x, y - .23, -.6, 1).box(.63, .05, .3, x, y - .235, -2.3, 1); solid(x, -3.72, .5); for (const z of [-2.8, -1.8, -.8, .2]) solid(x, z, .5); W.steam = V(x, 2.75, -3.72); }
  // a tank that lies on two saddles
  { const x = -12.22, y = .72; pt.color(.50, .49, .44).tube([V(x, y, 5.55), V(x, y, 5.62), V(x, y, 5.74), V(x, y, 7.36), V(x, y, 7.48), V(x, y, 7.55)], [.04, .30, .42, .42, .30, .04], 18, 2, 1); for (const z of [6.0, 7.1]) { ir.color(.13, .135, .14).box(.72, .34, .10, x, .17, z, 1); ir.color(...RUST[2]).tube(ringP(.425, 0, 0, 18).map(p => V(x + p.x, y + p.y, z)), .012, 4); } ir.color(.42, .16, .08).tube([V(x + .1, y + .42, 6.5), V(x + .1, y + .62, 6.5), V(x + .5, y + .62, 6.5), V(x + .5, .05, 6.5)], .02, 6); ir.color(.50, .07, .04).box(.10, .05, .10, x + .1, y + .66, 6.5, 1); solid(x, 6.1, .55); solid(x, 7.0, .55); }
  // a tray of cables along the east wall, to a cabinet of switches with one green lamp
  { const x = 12.44, y = .50, z0 = -4.25, z1 = 3.75; ir.color(...GAL); for (const a of [-.16, .16]) ir.box(.025, .07, z1 - z0, x + a, y, (z0 + z1) / 2, 1); for (let z = z0 + .15; z < z1; z += .3) ir.box(.32, .018, .03, x, y - .02, z, 1); for (let z = z0 + .3; z < z1; z += 1.55) { ir.color(.15, .155, .16).box(.04, y, .04, x - .17, y / 2, z, 1); ir.color(...RUST[R() * 3 | 0]).box(.09, .012, .09, x - .17, .006, z, 1); }
    for (let i = 0; i < 5; i++) { const a = -.11 + i * .055, c = i % 2 ? [.035, .035, .04] : [.06, .05, .03]; ir.color(...c).tube([V(x + a, y + .03, z0 - .1), V(x + a + (R() - .5) * .02, y + .035, (z0 + z1) / 2), V(x + a, y + .03, z1), V(x + a, y + .35 + i * .08, z1 + .25), V(12.62, y + .45 + i * .09, z1 + .55)], .016, 5); }
    K.move(12.58, 0, 4.75, -Math.PI / 2, () => { ir.color(.15, .155, .16).box(.05, .3, .05, -.38, .15, 0, 1).box(.05, .3, .05, .38, .15, 0, 1); pt.color(.24, .28, .27).box(.95, 1.55, .36, 0, 1.07, 0, 1); pt.color(.20, .235, .225).box(.44, 1.40, .02, -.23, 1.07, .185, 1).box(.44, 1.40, .02, .23, 1.07, .185, 1); ir.color(.5, .5, .5).box(.03, .16, .03, -.04, 1.05, .205, 1); pt.color(.72, .58, .05).box(.16, .14, .005, .23, 1.45, .197, 1); lg.color(.03, .40, .10).box(.035, .035, .02, -.36, 1.68, .19); ir.color(.13, .135, .14).box(1.02, .03, .42, 0, 1.86, 0, 1); }); solid(12.58, 4.75, .6); }
  // on the roof of the stair house: a mast of steel with aerials and a red lamp, and two lamps that look at the landing place
  K.move(-11.2, 3.16, -11.5, 0, () => { const H = 6.4, P = (y, i) => { const a = i * 2.0944 + .5, r = .34 - .20 * y / H; return V(Math.sin(a) * r, y, Math.cos(a) * r); }; ir.color(.42, .43, .45); for (let i = 0; i < 3; i++) ir.tube([P(0, i), P(H, i)], .022, 5); for (let k = 0; k < 8; k++) for (let i = 0; i < 3; i++) { const y0 = k * H / 8, y1 = (k + 1) * H / 8; ir.tube([P(y0, i), P(y1, (i + 1) % 3)], .010, 4).tube([P(y1, i), P(y1, (i + 1) % 3)], .010, 4); }
    ir.tube([V(0, H, 0), V(0, H + 1.3, 0)], .012, 5); B.lampcool.color(1, 1, 1).box(.13, .13, .13, 0, H + .06, 0); pt.color(.70, .70, .68); for (const [a, y] of [[.4, 4.6], [2.5, 4.9], [4.6, 4.3]]) pt.box(.16, 1.1, .08, Math.sin(a) * .38, y, Math.cos(a) * .38, 1); pt.color(.62, .62, .60).turn([[.001, .0], [.30, .02], [.30, .14], [.001, .18]], 16, 1, 1); });
  K.move(-8.02, 3.16, -8.98, .66, () => { ir.color(.16, .165, .18).tube([V(0, 0, 0), V(0, .9, 0)], .03, 6).box(.9, .04, .04, 0, .9, 0, 1); for (const a of [-.3, .3]) { pt.color(.10, .10, .11).box(.34, .24, .16, a, 1.04, .04, 1); lg.color(1.5, 1.35, 1.1).box(.30, .20, .012, a, 1.04, .125); } });
  // a wind sock on a pole: every landing place has one
  K.move(1.75, 0, 12.45, 0, () => { ir.color(.55, .55, .56).tube([V(0, 0, 0), V(0, 4.3, 0)], .03, 7); ir.color(.14, .14, .15).box(.26, .03, .26, 0, .015, 0, 1); ir.color(.5, .5, .5).tube(ringP(.2, 0, 0, 14).map(p => V(.02, 4.2 + p.y, p.x)), .008, 4); }); solid(1.75, 12.45, .16); W.sockAt = V(1.77, 4.2, 12.45);
  // lamps in the floor around the machine: cold light from below
  for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28319 + .52, x = Math.sin(a) * 3.9, z = 1.6 + Math.cos(a) * 3.9; ir.color(.07, .07, .075).box(.34, .02, .34, x, .010, z, 1); lg.color(.42, .62, .95).box(.24, .012, .24, x, .020, z); }
}
// ---- light and life, after K.done(). The white machine is new and dear: three lights that a wet floor gives back
export function live2(K, scene, W, Q) {
  const L0 = W.lum.position;
  // from the stair house: warm and strong, the only lamp here with a shadow of its own
  const key = new T.SpotLight(new T.Color(1, .90, .76), 620, 40, .44, .8, 2); key.position.set(-8.0, 4.25, -8.9); key.target.position.set(.4, .9, 1.9); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.camera.near = 2; key.shadow.camera.far = 40; key.shadow.bias = -.0012; key.shadow.normalBias = .03; key.shadow.radius = 3; scene.add(key, key.target); W.key2 = key;
  // from the floor lamps: cold, on the belly and the far wing
  const cold = new T.PointLight(new T.Color(.30, .62, 1.0), 9, 11, 1.6); cold.position.set(2.8, .35, 5.0); scene.add(cold);
  // from the town: the colours of the big screen in the east on everything that is wet
  const glow = new T.PointLight(new T.Color(1, .28, .50), 34, 46, 1.2); glow.position.set(17, 7.5, 6); scene.add(glow); W.glow2 = glow; const c1 = new T.Color(1, .28, .50), c2 = new T.Color(.25, .75, 1);
  W.up.push(t => { const k = .5 + .5 * Math.sin(t * .23); glow.color.copy(c1).lerp(c2, smooth(.35, .65, k)); glow.intensity = 30 + 8 * Math.sin(t * .7); });
  // the machine gives back more of what is around it
  W.lum.userData.body.material.envMapIntensity = 1.75;
}
// for the story of the flight (roof.js): how far the camera may see in this place
export const far2 = FAR2;
