// The new look, second half: what is done to the finished picture in a pilot place (see look2.js, look2-world.js).
// Shadows at the feet (a short walk toward the sun in the picture itself), ambient shade that spares what stands in full sun,
// an eye that adapts, a blur when the camera is fast, one colour table for each place.
// post.js is not changed. look2Post(post) gives the Post of the game a second way to draw; it is only taken for a scene that dress() has marked.
import * as T from './lib/three.module.min.js';
// key: the brightness the eye is used to in this place (the mean of the picture before the film curve). amt: how far the eye follows (0 = not at all), lo..hi: its limits.
// cs: strength of the shadows at the feet, len: their length in metres. blur: blur of a fast camera (0 = none).
// glow: how much bright things shine into the air (with its colour), th: from which brightness on. roll: how softly bright things end (0 = as before).
// deep: how dark it gets where the light of the sky does not reach (under awnings, in doorways, under cars), deepC: its colour.
// split: sun and shade get two colours, sunC and shadeC; read from the real shadows, not from the brightness. air: times the haze of the place, halo: glow of the haze around the sun, rays: times the light shafts.
// grade: the colour table, see table().
export const LOOKS = {
  // late morning: warm stone, cool shade
  street: { key: .155, amt: .5, lo: .80, hi: 1.35, cs: .9, len: .30, blur: .55, glow: [.17, .15, .12], th: [1.5, 5], roll: .10, deep: .85, deepC: [.13, .15, .21], split: 1, sunC: [1.10, 1.0, .87], shadeC: [.84, .91, 1.04], air: 1.9, halo: .55, rays: 1.5,
    grade: { lift: [.000, .002, .008], gain: [1.02, 1.0, .97], gamma: [1, 1, 1], sat: 1.10, con: 1.10, toe: .18, fade: 0, lo: [.90, .98, 1.10], hi: [1.05, 1.01, .93], skin: .6 } },
  // golden hour, deep teal shadows
  school: { key: .125, amt: .45, lo: .88, hi: 1.35, cs: .9, len: .26, blur: .55, glow: [.26, .19, .11], th: [1.1, 4], roll: .14, deep: .85, deepC: [.07, .13, .16], split: 1, sunC: [1.12, .99, .80], shadeC: [.78, .91, .99], air: 1.15, halo: .45, rays: 1.6,
    grade: { lift: [.000, .004, .008], gain: [1.04, 1.0, .94], gamma: [1.02, 1, .97], sat: 1.12, con: 1.12, toe: .22, fade: 0, lo: [.74, 1.0, 1.10], hi: [1.09, 1.0, .85], skin: .6 } },
  // wave 1, the roof in Tokyo at night: blue-green shade, warm lamps; the haze of the town is made by the town itself (roof2.js), so air is 0
  roof: { key: .075, amt: .3, lo: .85, hi: 1.25, cs: .7, len: .26, blur: .5, glow: [.21, .18, .20], th: [1.2, 5], roll: .12, deep: .55, deepC: [.10, .11, .17], split: 1, sunC: [.94, .99, 1.07], shadeC: [1.03, .97, 1.0], air: 0, halo: 0, rays: .3,
    grade: { lift: [.001, .004, .012], gain: [1.03, 1.0, .98], gamma: [1, 1, 1.02], sat: 1.04, con: 1.12, toe: .20, fade: 0, lo: [.84, .98, 1.12], hi: [1.07, 1.0, .92], skin: .6 } },
  // film of 1989: a little faded, a strong blue sky
  newyork: { key: .165, amt: .5, lo: .80, hi: 1.35, cs: .9, len: .30, blur: .55, glow: [.16, .14, .11], th: [1.5, 5], roll: .10, deep: .85, deepC: [.13, .14, .19], split: 1, sunC: [1.09, 1.0, .86], shadeC: [.86, .91, 1.01], air: 2.2, halo: .5, rays: 1.5,
    grade: { lift: [.006, .006, .010], gain: [1.02, 1.0, .96], gamma: [1, 1.015, .97], sat: .93, con: 1.07, toe: .10, fade: .035, lo: [.95, 1.01, 1.06], hi: [1.05, 1.0, .90], hue: [215, 45, 1.45], skin: .6 } },
  // the tropics at noon: a hard warm sun, blue shade, a strong sea, and the glow of the lava kept warm
  reunion: { key: .155, amt: .5, lo: .80, hi: 1.35, cs: .9, len: .30, blur: .5, glow: [.18, .14, .10], th: [1.5, 5], roll: .10, deep: .85, deepC: [.10, .14, .20], split: 1, sunC: [1.10, 1.0, .86], shadeC: [.84, .92, 1.05], air: 1.7, halo: .5, rays: 1.2,
    grade: { lift: [.000, .002, .006], gain: [1.03, 1.0, .96], gamma: [1, 1, 1], sat: 1.10, con: 1.10, toe: .18, fade: 0, lo: [.90, .98, 1.10], hi: [1.05, 1.01, .93], skin: .6 } },
  // winter noon in the mountains of Kabylia: strong sun, cool clear shade, green that stays green (the take-off, liftoff2.js)
  liftoff: { key: .17, amt: .4, lo: .85, hi: 1.2, cs: .9, len: .30, blur: .5, glow: [.17, .16, .14], th: [1.6, 5], roll: .10, deep: .7, deepC: [.12, .15, .21], split: 1, sunC: [1.08, 1.0, .90], shadeC: [.86, .92, 1.05], air: 1.5, halo: .5, rays: 1.2,
    grade: { lift: [.000, .002, .006], gain: [1.02, 1.0, .98], gamma: [1, 1, 1], sat: 1.08, con: 1.08, toe: .14, fade: 0, lo: [.92, .99, 1.08], hi: [1.04, 1.01, .95], skin: .6 } },
  // the dark, home. Night: blue moon air, warm lamps and windows; the shade is lifted so that one can read it on a laptop in a bright room
  darkhome: { key: .060, amt: .35, lo: .80, hi: 1.4, cs: .5, len: .25, blur: .5, glow: [.32, .23, .13], th: [.9, 4], roll: .12, deep: .7, deepC: [.06, .07, .10], split: 1, sunC: [.97, 1.0, 1.04], shadeC: [.92, .95, 1.02], air: 1.25, halo: .35, rays: 1.0,
    grade: { lift: [.005, .007, .011], gain: [1.0, 1.0, 1.0], gamma: [1, 1, 1], sat: .90, con: 1.10, toe: .10, fade: .008, lo: [.88, .97, 1.08], hi: [1.12, 1.0, .84], skin: .6 } },
  // the same place in the morning: low warm sun, long shadows, mist
  darkhome_am: { key: .150, amt: .45, lo: .85, hi: 1.35, cs: .9, len: .30, blur: .55, glow: [.24, .18, .11], th: [1.2, 4.5], roll: .12, deep: .8, deepC: [.10, .12, .17], split: 1, sunC: [1.12, .98, .82], shadeC: [.82, .90, 1.02], air: 1.4, halo: .5, rays: 1.5,
    grade: { lift: [.002, .003, .008], gain: [1.03, 1.0, .95], gamma: [1.01, 1, .98], sat: 1.08, con: 1.08, toe: .14, fade: .01, lo: [.84, .98, 1.10], hi: [1.08, 1.0, .88], skin: .6 } },
  // dusk in a kiln town: the fire is the one warm thing, the rest is cool and dim
  china: { key: .095, amt: .4, lo: .85, hi: 1.25, cs: .9, len: .26, blur: .55, glow: [.30, .19, .09], th: [1.1, 4], roll: .14, deep: .85, deepC: [.06, .09, .16], split: 1, sunC: [1.10, .97, .82], shadeC: [.82, .91, 1.03], air: 1.0, halo: .4, rays: 1.5,
    grade: { lift: [.000, .003, .008], gain: [1.03, 1.0, .95], gamma: [1.02, 1, .98], sat: 1.08, con: 1.10, toe: .20, fade: 0, lo: [.82, .97, 1.10], hi: [1.08, 1.0, .86], skin: .6 } },
  // the cell of the dark: one hard warm lamp through the bars, cold moon at the window. The eye hardly adapts (the dark must stay dark), the corners are deep, the lamp glows into the dust
  cell: { key: .070, amt: .25, lo: .85, hi: 1.25, cs: .5, len: .22, blur: .4, glow: [.30, .22, .13], th: [1.0, 4], roll: .12, deep: .75, deepC: [.05, .06, .085], split: 1, sunC: [.96, 1.0, 1.06], shadeC: [1.0, 1.0, 1.0], air: 1.0, halo: 0, rays: 1.0,
    grade: { lift: [.003, .005, .009], gain: [1.02, 1.0, .97], gamma: [1, 1, 1], sat: .96, con: 1.12, toe: .16, fade: .006, lo: [.86, .98, 1.10], hi: [1.10, 1.0, .86], skin: .6 } },
  // Mafate, a hole in the mountains at noon: hard sun on green walls, blue air in the depth, white cloud below. The cloud and the far haze are drawn by mafate2.js, so the air of the picture is off
  mafate: { key: .16, amt: .45, lo: .80, hi: 1.30, cs: .9, len: .30, blur: .5, glow: [.17, .15, .12], th: [1.6, 5], roll: .10, deep: .8, deepC: [.09, .13, .19], split: 1, sunC: [1.09, 1.0, .88], shadeC: [.84, .92, 1.06], air: 0, halo: .4, rays: 1.2,
    grade: { lift: [.000, .002, .006], gain: [1.03, 1.0, .96], gamma: [1, 1, 1], sat: .98, con: 1.10, toe: .16, fade: 0, lo: [.90, .98, 1.10], hi: [1.05, 1.01, .93], skin: .6 } },
  // wave 2, the city that waits. First the morning is held back: dim, a warm band at the horizon under a blue sky. White stays white: blue is only the shade. The lamp in the garden and a few lit panes are the warm things
  wish: { key: .100, amt: .4, lo: .85, hi: 1.3, cs: .8, len: .26, blur: .5, glow: [.22, .20, .18], th: [1.2, 4.5], roll: .12, deep: .6, deepC: [.09, .10, .13], split: 1, sunC: [1.02, 1.0, .97], shadeC: [.94, .97, 1.03], air: 1.0, halo: .3, rays: 1.2,
    grade: { lift: [.003, .004, .007], gain: [1.0, 1.0, 1.0], gamma: [1, 1, 1], sat: .98, con: 1.08, toe: .16, fade: 0, lo: [.93, .98, 1.06], hi: [1.04, 1.0, .95], skin: .6 } },
  // then the sun comes: low, long shadows over polished stone, and the porcelain is white, not yellow (wish2.js switches to this row when W.dawn passes one half)
  wish_am: { key: .150, amt: .45, lo: .85, hi: 1.35, cs: .9, len: .30, blur: .5, glow: [.22, .20, .16], th: [1.3, 4.5], roll: .12, deep: .8, deepC: [.10, .12, .17], split: 1, sunC: [1.05, 1.0, .93], shadeC: [.90, .95, 1.03], air: 1.2, halo: .5, rays: 1.5,
    grade: { lift: [.001, .003, .007], gain: [1.01, 1.0, .985], gamma: [1, 1, 1], sat: 1.05, con: 1.08, toe: .16, fade: 0, lo: [.90, .98, 1.08], hi: [1.03, 1.0, .95], skin: .6 } },
  // wave 2, the home in London: a grey morning with rain. Cool, soft, a little flat outside; inside one warm lamp. The eye follows a little (kitchen, then the darker room upstairs); no sun, so no halo and no shafts
  london: { key: .108, amt: .35, lo: .85, hi: 1.35, cs: .45, len: .22, blur: .4, glow: [.20, .17, .13], th: [1.15, 4], roll: .12, deep: .15, deepC: [.07, .08, .10], split: 1, sunC: [.97, 1.0, 1.04], shadeC: [1.02, 1.0, .98], air: 2.4, halo: 0, rays: 0,
    grade: { lift: [.002, .004, .008], gain: [1.02, 1.0, .98], gamma: [1, 1, 1], sat: 1.0, con: 1.08, toe: .16, fade: .004, lo: [.96, .99, 1.04], hi: [1.04, 1.0, .95], skin: .6 } },
};
// wave 2, Beaubreuil by day (beau2.js): a late afternoon in summer. Warm low sun on pale concrete, cool blue shade between the blocks, haze toward the far towers
LOOKS.beaubreuil = { key: .155, amt: .5, lo: .80, hi: 1.35, cs: .7, len: .30, blur: .55, glow: [.18, .15, .11], th: [1.5, 5], roll: .10, deep: .6, deepC: [.16, .17, .21], split: 1, sunC: [1.11, 1.0, .85], shadeC: [.90, .94, 1.02], air: .95, halo: .36, rays: 1.3,
  grade: { lift: [.006, .008, .012], gain: [1.03, 1.0, .96], gamma: [1, 1, 1], sat: 1.08, con: 1.06, toe: .10, fade: 0, lo: [.90, .98, 1.10], hi: [1.06, 1.01, .92], skin: .6 } };
// The Last Key and 4:13 are the same quarter a little later: the same table
LOOKS.last = LOOKS.after = LOOKS.beaubreuil;
// a colour table as a picture: 32 small squares side by side, red to the right, green up, blue from square to square. Made once for each place from a few numbers;
// a table from a grading program (32 x 32 x 32) can be loaded into the same picture instead.
const TABLES = {};
export function table(id) {
  if (TABLES[id]) return TABLES[id]; const G = rowOf(id).grade, N = 32, d = new Uint8Array(N * N * N * 4), sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  for (let b = 0; b < N; b++) for (let g = 0; g < N; g++) for (let r = 0; r < N; r++) {
    let c = [r / 31, g / 31, b / 31]; const l0 = c[0] * .2126 + c[1] * .7152 + c[2] * .0722, lo = 1 - sm(0, .45, l0), hi = sm(.55, 1, l0);
    const c0 = c.slice(), mx = Math.max(...c), mn = Math.min(...c), ch = mx - mn, hue = ch < 1e-4 ? 0 : (mx === c[0] ? ((c[1] - c[2]) / ch + 6) % 6 : mx === c[1] ? (c[2] - c[0]) / ch + 2 : (c[0] - c[1]) / ch + 4) * 60, st = mx < 1e-4 ? 0 : ch / mx;
    c = c.map((v, i) => { v = v * G.gain[i] + G.lift[i] * (1 - v); v *= 1 + (G.lo[i] - 1) * lo + (G.hi[i] - 1) * hi; v = Math.pow(Math.max(v, 0), 1 / G.gamma[i]); v = .45 + (v - .45) * G.con; if (G.toe && v < .5) v = .5 * Math.pow(Math.max(v, 0) * 2, 1 + G.toe); return (G.fade || 0) + v * (1 - (G.fade || 0)); });
    // one colour made stronger (hue in degrees, width, times), for a sky
    let sat = G.sat; if (G.hue) { const dh = Math.abs(((hue - G.hue[0] + 540) % 360) - 180); sat *= 1 + (G.hue[2] - 1) * (1 - sm(G.hue[1] * .5, G.hue[1], dh)) * sm(.08, .3, st); }
    const l = c[0] * .2126 + c[1] * .7152 + c[2] * .0722; c = c.map(v => l + (v - l) * sat);
    // skin keeps its own colour: hues of skin, not grey and not pure, go only part of the way (the brightness goes all the way)
    if (G.skin) { const dh = Math.abs(((hue - 24 + 540) % 360) - 180), sk = (1 - sm(12, 26, dh)) * sm(.14, .28, st) * (1 - sm(.62, .8, st)) * sm(.1, .25, mx) * G.skin, l1 = c0[0] * .2126 + c0[1] * .7152 + c0[2] * .0722, f = l1 > 1e-3 ? l / l1 : 1; c = c.map((v, i) => v + (Math.min(1, c0[i] * f) - v) * sk); }
    const k = (b * N + r + g * N * N) * 4; for (let i = 0; i < 3; i++) d[k + i] = Math.round(Math.min(1, Math.max(0, c[i])) * 255); d[k + 3] = 255;
  }
  const t = new T.DataTexture(d, N * N, N, T.RGBAFormat, T.UnsignedByteType); t.minFilter = t.magFilter = T.LinearFilter; t.generateMipmaps = false; t.colorSpace = T.NoColorSpace; t.needsUpdate = true; return TABLES[id] = t;
}
const VS = `varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }`;
const NOISE = `float ign(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }`;
const DEPTH = `uniform sampler2D tDepth; uniform mat4 iP; uniform float near,far;
float lin(float d){ return near*far/(far-d*(far-near)); }
vec3 vpos(vec2 u){ float d=texture2D(tDepth,u).x; vec4 p=iP*vec4(vec3(u,d)*2.-1.,1.); return p.xyz/p.w; }`;
const swap = (src, a, b) => { if (!src.includes(a)) throw new Error('look2: post.js has changed near "' + a.slice(0, 40) + '"'); return src.replace(a, b); };
// A row of LOOKS with numbers missing (a place added later) takes them from the row of the old town: a missing number must never break the picture.
const ROWS = {}, rowOf = id => ROWS[id] || (ROWS[id] = { ...LOOKS.street, ...(LOOKS[id] || {}), grade: { ...LOOKS.street.grade, ...((LOOKS[id] || {}).grade || {}) } });
export function look2Post(post) {
  if (post.look2) return post.look2; const U = x => ({ value: x }), M = (f, u, o = {}) => new T.ShaderMaterial({ vertexShader: VS, fragmentShader: f, uniforms: u, depthTest: false, depthWrite: false, ...o }), s = post.shared, X = post.look2 = { prev: new T.Matrix4(), VP: new T.Matrix4(), first: true, lastT: 0, lastPos: new T.Vector3(), lastDir: new T.Vector3(), dbg: {} };
  try {
    // 1. ambient shade as before (red), and beside it: is there something between this point and the sun within a hand's width (green)? How much it faces the sun (blue)
    X.ao = M(swap(swap(post.ao.fragmentShader, 'uniform float proj;', 'uniform float proj,csLen; uniform vec3 sunV; uniform mat4 pM;'), 'gl_FragColor=vec4(vec3(clamp(1.-s*.055,0.,1.)),1.);', `float cs=0., nl=dot(N,sunV);
        if(csLen>0.&&-P.z<34.&&nl>.03){ float len=csLen*(1.+(-P.z)*.05), j=ign(gl_FragCoord.xy+17.3); vec3 o=P+N*(.005+(-P.z)*.0016);
          for(int i=0;i<10;i++){ float f=(float(i)+j)/10.; vec3 q=o+sunV*len*f; vec4 h=pM*vec4(q,1.); vec2 u=h.xy/h.w*.5+.5; if(u.x<0.||u.x>1.||u.y<0.||u.y>1.) break; float dz=-q.z-lin(texture2D(tDepth,u).x); if(dz>.004+f*.012&&dz<.03+len*.2){ cs=1.-f*f*.55; break; } }
          cs*=1.-smoothstep(22.,34.,-P.z); }
        // how much of the sky a place sees, over two and a half metres: dark under roofs, in doorways, under cars
        float s2=0., R2=2.5, rad2=min(R2*proj/-P.z,.42); for(int i=0;i<8;i++){ float k2=(float(i)+.6)/8., a2=a0*1.7+float(i)*2.39996; vec2 o2=vec2(cos(a2),sin(a2))*rad2*sqrt(k2); o2.x*=px.x/px.y; vec3 q2=vpos(v+o2)-P; float dq=length(q2); s2+=max(0.,dot(q2,N)/max(dq,.001)-.10)*(1.-smoothstep(R2*.55,R2*1.15,dq)); }
        gl_FragColor=vec4(clamp(1.-s*.055,0.,1.),1.-cs,clamp(nl,0.,1.),clamp(1.-s2*.275,0.,1.));`), { ...post.ao.uniforms, csLen: U(.3), sunV: U(new T.Vector3()), pM: U(new T.Matrix4()) });
    // 2. the old mixing pass, with two changes: ambient shade is weak where the sun really shines (read from the sun's own shadow pictures), and the shadows at the feet are laid into the sun light only
    let c = post.comp.fragmentShader;
    c = swap(c, 'uniform float useAO,dens;', `uniform float useAO,dens,sunE,amb,csK,hasNear,hasFar,deep,split,airK,halo,raysK; uniform vec3 deepC,sunC,shadeC; uniform sampler2D tSh0,tSh1; uniform mat4 mSh0,mSh1; uniform vec2 shB;
      #include <packing>
      float shTap(sampler2D m,vec3 q,float b){ return step(q.z-b,unpackRGBAToDepth(texture2D(m,q.xy))); }
      float sunLit(vec3 Wp){ vec4 h=mSh1*vec4(Wp,1.); vec3 q=h.xyz/h.w; vec2 e=abs(q.xy-.5)*2.; if(hasNear>.5&&max(e.x,e.y)<.97&&q.z<1.&&q.z>0.) return shTap(tSh1,q,shB.y); if(hasFar<.5) return 1.; h=mSh0*vec4(Wp,1.); q=h.xyz/h.w; if(q.x<0.||q.x>1.||q.y<0.||q.y>1.||q.z>1.) return 1.; return shTap(tSh0,q,shB.x); }`);
    c = swap(c, 'float a=0.,w=0.;', 'vec4 a=vec4(0.); float w=0.;'); c = swap(c, 'a+=texture2D(tAO,u).r*k;', 'a+=texture2D(tAO,u)*k;');
    c = swap(c, 'c*=mix(vec3(1.),mix(vec3(.10,.09,.09),vec3(1.),a),.90); }', `vec3 Wq=(camW*vec4(P,1.)).xyz; float lit=sunLit(Wq)*smoothstep(.02,.12,a.z), dir=sunE*a.z*.318, part=dir/(dir+amb);
          c*=mix(vec3(1.),mix(vec3(.10,.09,.09),vec3(1.),a.x),.90*(1.-.8*lit*part)); c*=1.-(1.-a.y)*lit*part*csK;
          // lamps, signs and paper windows are left alone: they are bright without the sun
          float em=1.-smoothstep(.55,1.5,max(c.r,max(c.g,c.b))), nearK=1.-smoothstep(60.,90.,z);
          c*=mix(vec3(1.),mix(deepC,vec3(1.),a.w),deep*(1.-lit*part)*em); c*=mix(vec3(1.),mix(mix(vec3(1.),shadeC,em),sunC,lit),split*nearK); }`);
    c = swap(c, 'vec3 fc=mix(cool,warm,pow(s,3.5))+warm*1.1*pow(s,28.);', 'vec3 fc=mix(cool,warm,pow(s,3.5))+warm*1.1*pow(s,28.)+warm*halo*pow(s,7.);'); c = swap(c, 'float f=1.-exp(-dens*(', 'float f=1.-exp(-dens*airK*('); c = swap(c, 'c+=texture2D(tR,v).rgb*rays;', 'c+=texture2D(tR,v).rgb*rays*raysK;');
    X.comp = M(c, { ...post.comp.uniforms, sunE: U(10), amb: U(.5), csK: U(.9), deep: U(0), split: U(0), airK: U(1), halo: U(0), raysK: U(1), deepC: U(new T.Vector3(.1, .1, .1)), sunC: U(new T.Vector3(1, 1, 1)), shadeC: U(new T.Vector3(1, 1, 1)), hasNear: U(0), hasFar: U(0), tSh0: U(null), tSh1: U(null), mSh0: U(new T.Matrix4()), mSh1: U(new T.Matrix4()), shB: U(new T.Vector2(.001, .0004)) });
    // 3. soft background with 24 looks instead of 64 (speed)
    X.dof = M(post.dof.fragmentShader.replace('i<64', 'i<24').replace('/64.)', '/24.)'), post.dof.uniforms);
    // 4. a fast camera blurs the world (copied from the Tokyo race). What is nearer than the hero stays sharp: the hero moves with the camera
    X.mb = M(`varying vec2 v; uniform sampler2D tC; uniform mat4 camW,pVP; uniform float k,nearZ; ${DEPTH} ${NOISE}
      void main(){ vec4 c=texture2D(tC,v); vec3 P=vpos(v); if(-P.z<nearZ){ gl_FragColor=c; return; } vec4 q=pVP*camW*vec4(P,1.); vec2 u=(v-(q.xy/q.w*.5+.5))*k; float l=length(u); u*=min(1.,.045/max(l,1e-5)); if(l<.0012||q.w<=0.){ gl_FragColor=c; return; }
        vec4 s=vec4(c.rgb,1.)*.5; float j=ign(gl_FragCoord.xy); for(int i=0;i<11;i++){ vec2 w=v-u*((float(i)+j)/11.-.5); float o=step(0.,w.x)*step(w.x,1.)*step(0.,w.y)*step(w.y,1.)*step(nearZ,lin(texture2D(tDepth,w).x)); s+=vec4(min(texture2D(tC,w).rgb,vec3(24.)),1.)*o; } gl_FragColor=vec4(s.rgb/s.a,1.); }`, { ...s, tC: U(null), camW: U(new T.Matrix4()), pVP: U(new T.Matrix4()), k: U(1), nearZ: U(3.3) });
    // 5. the eye: how bright is the picture (a small picture of it, then one point that follows slowly)
    X.lumA = M(`varying vec2 v; uniform sampler2D tC; uniform vec2 px; void main(){ float s=0.; for(int y=0;y<4;y++)for(int x=0;x<4;x++){ vec3 c=min(texture2D(tC,v+(vec2(x,y)-1.5)*px).rgb,vec3(16.)); float l=dot(c,vec3(.2126,.7152,.0722)); if(!(l>=0.&&l<=64.)) l=.1; s+=log(max(l,.003)); } gl_FragColor=vec4(s/16.); }`, { tC: U(null), px: U(new T.Vector2(1 / 128, 1 / 72)) });
    X.lumB = M(`varying vec2 v; uniform sampler2D tL,tP; uniform float up,down,first,key,amt,lo,hi; void main(){ float s=0.,w=0.; for(int y=0;y<18;y++)for(int x=0;x<32;x++){ vec2 u=(vec2(x,y)+.5)/vec2(32.,18.); float k=1.-.7*length(u-.5); s+=texture2D(tL,u).r*k; w+=k; }
        float avg=exp(s/w); if(!(avg>0.&&avg<64.)) avg=key; float e=clamp(pow(key/avg,amt),lo,hi), p=texture2D(tP,vec2(.5)).r; if(!(e>=lo&&e<=hi)) e=1.; if(!(p>=lo&&p<=hi)) p=e; gl_FragColor=vec4(first>.5?e:mix(p,e,e<p?up:down),avg,0.,1.); }`, { tL: U(null), tP: U(null), up: U(.1), down: U(.03), first: U(1), key: U(.4), amt: U(.5), lo: U(.7), hi: U(1.5) });
    const ft = { type: T.HalfFloatType, depthBuffer: false, minFilter: T.NearestFilter, magFilter: T.NearestFilter }; X.lumT = new T.WebGLRenderTarget(32, 18, ft); X.adA = new T.WebGLRenderTarget(1, 1, ft); X.adB = new T.WebGLRenderTarget(1, 1, ft);
    // 6. the last pass: the exposure follows the eye, and the colour table of the place comes after the film curve
    let f = post.fin.fragmentShader;
    f = swap(f, 'uniform float t,fade,expo,flash,sat,aspect;', `uniform float t,fade,expo,flash,sat,aspect,lutK,roll; uniform vec3 glowC; uniform sampler2D tAd,tLut;
      vec3 lut(vec3 c){ c=clamp(c,0.,1.); float b=c.b*31., b0=floor(b); vec2 u=vec2((c.r*31.+.5)/1024.,(c.g*31.+.5)/32.); return mix(texture2D(tLut,u+vec2(b0/32.,0.)).rgb,texture2D(tLut,u+vec2(min(b0+1.,31.)/32.,0.)).rgb,b-b0); }`);
    f = swap(f, 'c+=texture2D(tB,v).rgb*.06;', 'c+=texture2D(tB,v).rgb*glowC;'); f = swap(f, 'c*=expo;', '{ float ad=texture2D(tAd,vec2(.5)).r; c*=expo*((ad>.3&&ad<4.)?ad:1.); } { float m=max(c.r,max(c.g,c.b)); c*=(1.+m*roll*.15)/(1.+m*roll); }'); f = swap(f, 'c=pow(max(c,0.),vec3(1./2.2));', 'c=pow(max(c,0.),vec3(1./2.2)); c=mix(c,lut(c),lutK);');
    X.fin = M(f, { ...post.fin.uniforms, lutK: U(1), roll: U(0), glowC: U(new T.Vector3(.06, .06, .06)), tAd: U(null), tLut: U(null) });
    // the glow begins later than in the old picture: the sun, lamps, signs and wet ground shine, a white wall in the sun does not
    X.down = M(swap(swap(post.down.fragmentShader, 'uniform float first;', 'uniform float first; uniform vec2 th;'), 'c*=smoothstep(.75,2.2,l);', 'c*=smoothstep(th.x,th.y,l);'), { tC: U(null), px: U(new T.Vector2()), first: U(0), th: U(new T.Vector2(.75, 2.2)) });
  } catch (e) { console.warn(e.message + ': the picture stays the old one'); post.look2 = { off: true }; return post.look2; }
  // for tests: what the eye does now ({ e: exposure factor, avg: mean brightness of the picture })
  X.probe = () => { try { const b = new Uint16Array(4); post.r.readRenderTargetPixels(X.adA, 0, 0, 1, 1, b); return { e: +T.DataUtils.fromHalfFloat(b[0]).toFixed(3), avg: +T.DataUtils.fromHalfFloat(b[1]).toFixed(3) }; } catch (e) { return { err: e.message }; } };
  const old = post.render.bind(post);
  // A guard for a device that cannot do it (a phone): when drawing throws, or a shader did not link in the first pictures, the new look goes off, the old picture is drawn,
  // and the page loads again once with the old look, at the same place. Not in the mode of the test tools: there the error is only printed.
  const bad = (why, id) => { console.error('look2: ' + why + '. The new look is switched off.'); X.off = true; X.failed = why;
    try { if (typeof location === 'undefined' || /[?&]test\b/.test(location.search) || sessionStorage.getItem('starfall-look2-fail')) return; sessionStorage.setItem('starfall-look2-fail', why); localStorage.setItem('starfall-look2', '0'); const u = new URL(location.href); u.searchParams.set('look', 'old'); if (id) u.hash = '#' + id; history.replaceState(null, '', u); location.reload(); } catch { } };
  const broken = () => { try { const p = post.r.info.programs || []; for (const g of p) if (g.diagnostics && g.diagnostics.runnable === false) return (g.diagnostics.programLog || 'a shader did not link').slice(0, 160); } catch { } return ''; };
  X.n = 0;
  // !L.W: while a place is being built, clutter2() has already marked the scene (look2 = 1) and dress() has not made the record yet. A picture drawn in that moment failed and switched the new look off for good (seen: the walk with Papi opened after another place)
  post.render = (scene, cam, sunDir, t) => { const L = scene.userData.look2; if (!L || !L.W || X.off) { X.first = true; return old(scene, cam, sunDir, t); }
    try { draw(post, X, L, scene, cam, sunDir, t); X.n++; if (X.n === 3 || X.n === 40) { const w = broken(); if (w) bad('a shader failed on this device (' + w + ')', L.id); } } catch (e) { bad('drawing failed (' + e.message + ')', L.id); old(scene, cam, sunDir, t); } };
  return X;
}
const v3 = new T.Vector3(), v4 = new T.Vector3();
// the drawing itself: post.js render(), with the new passes in it. Keep the two in step when post.js changes
function draw(post, X, L, scene, cam, sunDir, t) {
  const r = post.r, S = post.set, s = post.shared, ac = r.autoClear, K = rowOf(L.id), Q = L.q || {}, on = n => Q[n] !== false; if (L.near) L.near.light.shadow.intensity = on('near') ? 2 : 0; r.setRenderTarget(post.main); r.clear(); r.render(scene, cam);
  s.tDepth.value = post.main.depthTexture; s.iP.value.copy(cam.projectionMatrixInverse); s.near.value = cam.near; s.far.value = cam.far; const w = post.w, h = post.h; r.autoClear = false;
  if (post.q.ao) { const a = X.ao.uniforms; a.proj.value = .5 * cam.projectionMatrix.elements[5]; a.px.value.set(1 / w, 1 / h); a.csLen.value = on('contact') ? K.len : 0; a.sunV.value.copy(sunDir).transformDirection(cam.matrixWorldInverse); a.pM.value.copy(cam.projectionMatrix); post.pass(X.ao, post.aoT); }
  const p = sunDir.clone().multiplyScalar(300).add(cam.position).project(cam), f = new T.Vector3(); cam.getWorldDirection(f); const facing = f.dot(sunDir); post.rays.uniforms.sun.value.set(p.x * .5 + .5, p.y * .5 + .5); post.rays.uniforms.on.value = T.MathUtils.smoothstep(facing, .35, .7); post.rays.uniforms.tC.value = post.main.texture; post.pass(post.rays, post.rayT);
  const c = X.comp.uniforms; c.tC.value = post.main.texture; c.tAO.value = post.aoT.texture; c.tR.value = post.rayT.texture; c.px.value.set(1 / w, 1 / h); c.camW.value.copy(cam.matrixWorld); c.sunDir.value.copy(sunDir); c.useAO.value = post.q.ao ? 1 : 0;
  { const sun = L.W.sun, n = L.near?.light, m0 = sun?.shadow?.map, m1 = n?.shadow?.map; c.hasFar.value = m0 ? 1 : 0; c.hasNear.value = m1 && on('near') ? 1 : 0; if (m0) { c.tSh0.value = m0.texture; c.mSh0.value.copy(sun.shadow.matrix); c.shB.value.x = Math.max(.0006, -sun.shadow.bias * 1.5); } if (m1) { c.tSh1.value = m1.texture; c.mSh1.value.copy(n.shadow.matrix); c.shB.value.y = Math.max(.0002, -n.shadow.bias * 1.5); } c.sunE.value = sun ? sun.intensity : 0; c.amb.value = L.S.amb; c.csK.value = on('contact') ? K.cs : 0; const bold = on('bold'); c.deep.value = bold ? K.deep : 0; c.split.value = bold ? K.split : 0; c.airK.value = bold ? K.air : 1; c.halo.value = bold ? K.halo : 0; c.raysK.value = bold ? K.rays : 1; c.deepC.value.fromArray(K.deepC); c.sunC.value.fromArray(K.sunC); c.shadeC.value.fromArray(K.shadeC); }
  post.pass(X.comp, post.A);
  let src = post.A, other = post.B; if (post.q.dof && S.aperture > .01) { const d = X.dof.uniforms; d.tC.value = src.texture; d.focus.value = S.focus; d.ap.value = S.aperture; d.asp.value.set(h / w, 1); post.pass(X.dof, other); [src, other] = [other, src]; }
  // the blur of a fast camera: only when the camera really moved fast since the last picture
  { const dt = Math.max(1 / 240, Math.min(.1, t - X.lastT || 1 / 60)); X.VP.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); cam.getWorldDirection(v3); const speed = (v4.copy(cam.position).sub(X.lastPos).length() / 3 + Math.acos(Math.min(1, v3.dot(X.lastDir)))) / dt;
    if (on('blur') && K.blur > 0 && !X.first && t > X.lastT && speed > .55 && speed < 40) { const m = X.mb.uniforms; m.tC.value = src.texture; m.camW.value.copy(cam.matrixWorld); m.pVP.value.copy(X.prev); m.k.value = K.blur * (1 / 60) / dt * Math.min(1, (speed - .55) / .6); m.nearZ.value = L.nearZ ?? 3.3; post.pass(X.mb, other); [src, other] = [other, src]; X.dbg.blur = 1; } else X.dbg.blur = 0;
    X.prev.copy(X.VP); X.lastPos.copy(cam.position); X.lastDir.copy(v3); X.dbg.speed = speed;
    // the eye
    if (on('eye') && K.amt > 0) { X.lumA.uniforms.tC.value = src.texture; post.pass(X.lumA, X.lumT); const b = X.lumB.uniforms; b.tL.value = X.lumT.texture; b.tP.value = X.adA.texture; b.first.value = X.first || !(t > X.lastT) ? 1 : 0; b.up.value = 1 - Math.exp(-dt / .45); b.down.value = 1 - Math.exp(-dt / 1.4); b.key.value = K.key; b.amt.value = K.amt; b.lo.value = K.lo; b.hi.value = K.hi; post.pass(X.lumB, X.adB); [X.adA, X.adB] = [X.adB, X.adA]; X.eye = 1; }
    else if (X.eye !== 0) { const b = X.lumB.uniforms; b.first.value = 1; b.amt.value = 0; b.tL.value = X.lumT.texture; b.tP.value = X.adA.texture; post.pass(X.lumB, X.adB); [X.adA, X.adB] = [X.adB, X.adA]; X.eye = 0; }
    X.lastT = t; X.first = false; }
  let prev = src.texture, pw = w, ph = h; post.mips.forEach((m, i) => { const d = X.down.uniforms; d.tC.value = prev; d.px.value.set(1 / pw, 1 / ph); d.first.value = i ? 0 : 1; if (on('bold')) d.th.value.fromArray(K.th); else d.th.value.set(.75, 2.2); post.pass(X.down, m); prev = m.texture; pw = m.width; ph = m.height; });
  for (let i = post.mips.length - 1; i > 0; i--) { const m = post.mips[i]; post.up.uniforms.tC.value = m.texture; post.up.uniforms.px.value.set(1 / m.width, 1 / m.height); post.pass(post.up, post.mips[i - 1]); }
  const F = X.fin.uniforms; F.tC.value = src.texture; F.tB.value = post.mips[0].texture; F.t.value = t; F.fade.value = S.fade; F.expo.value = S.exposure; F.flash.value = S.flash; F.sat.value = S.sat; F.aspect.value = w / h; F.cells.value.set(0, 0); F.tAd.value = X.adA.texture; F.tLut.value = table(L.id); F.lutK.value = on('grade') ? 1 : 0; if (on('bold')) { F.glowC.value.fromArray(K.glow); F.roll.value = K.roll; } else { F.glowC.value.set(.06, .06, .06); F.roll.value = 0; } post.pass(X.fin, null); r.autoClear = ac;
}
