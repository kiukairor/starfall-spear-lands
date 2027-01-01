// wish2.js: the new set of "The city that waits" (place `wish`). Only with the new look (look2For('wish')); wish.js calls city2() at the end of its make().
// What it builds: towers of mirror glass and white porcelain that show the real sky (towers2), a far town in the haze (inside towers2),
// a floor of polished dark stone with seams that mirrors a little (ground2), robots in small groups that are ready for a wish nobody made (groups2),
// and the light of the held-back morning and of the morning itself (dawn2, driven by W.dawn as before).
// The story, the ways, the rows in the square, Noon, the garden and every word are the old ones: nothing here is solid, and nothing stands where one can walk.
import * as T from './lib/three.module.min.js';
import { V, clamp, mix, smooth, Build, rng } from './kit.js';
import { floor } from './floor.js';
import { clutter2 } from './clutter.js';
import { tufts } from './nature.js';
import { water2 } from './water2.js';
const TAU = 6.28319, SHELL = [.70, .725, .745], GLASS = [.030, .046, .050], COBALT = [.035, .085, .34], DARK = [.030, .034, .040];
// ---- the numbers of the two lights. n: the morning is held back (W.dawn 0), d: the sun is there (W.dawn 1)
export const AIR2 = {
  k: [.25, .56], knee: [.45, .55], see: [1.0, .80], halo: [.25, .8],
  tintN: [.98, .93, .97], tintD: [1.0, 1.0, 1.0], lowN: [.17, .115, .10], lowD: [.38, .36, .36],
  // a warm band at the horizon, as the old sky of this place had it: peach below, blue above
  bandN: [.52, .29, .18], bandD: [.10, .07, .05],
  // the colour of the light from where the sun is. Before the morning it is nearly white, so that porcelain stays white and blue is only the shade
  sunN: [.58, .60, .68], sunD: [1.0, .93, .81],
};
// ---- outlines of the towers: they are vessels. [radius, height] from the ground up. A piece higher than 4 is glass, a shorter one porcelain
const KINDS = [
  // the flame
  [[3.3, 0], [3.7, 1.2], [3.5, 10], [2.7, 24], [1.5, 36], [.35, 45], [.001, 47]],
  // the stand with three plates
  [[1.9, 0], [1.5, 8.4], [5.0, 9.4], [5.3, 10.0], [5.0, 10.6], [1.5, 11.6], [1.3, 18.4], [4.1, 19.3], [4.3, 19.9], [4.1, 20.5], [1.2, 21.4], [1.0, 27.6], [2.7, 28.3], [2.8, 28.8], [.001, 30.4]],
  // the vase
  [[4.5, 0], [3.6, 6], [2.9, 13], [3.3, 20], [4.1, 26], [4.2, 27.4], [3.4, 27.9], [.001, 28]],
  // the bottle with a long neck
  [[3.0, 0], [3.9, 3.2], [4.1, 9], [3.6, 15], [1.5, 21], [1.15, 24.5], [1.1, 33], [1.7, 35.2], [1.75, 35.8], [1.2, 36.1], [.001, 36.2]],
];
const at = (P, y) => { for (let i = 1; i < P.length; i++) if (y <= P[i][1]) { const a = P[i - 1], b = P[i], t = (y - a[1]) / Math.max(.001, b[1] - a[1]); return mix(a[0], b[0], t * t * (3 - 2 * t)); } return 0; };
// one tower. nu: points around, fine: 1 = near (collars, hoops of blue), 0 = far away
function towerG(P, nu, fine) {
  const b = new Build();
  for (let i = 0; i < P.length - 1; i++) {
    const y0 = P[i][1], y1 = P[i + 1][1], tall = y1 - y0 > 4, n = tall ? Math.max(2, Math.round((y1 - y0) / (fine ? 2.4 : 7))) : (fine ? 3 : 1);
    b.color(...(tall ? GLASS : SHELL)).sheet(nu, n, (u, v) => { const y = mix(y0, y1, v), r = Math.max(.001, at(P, y)), a = u * TAU; return [Math.sin(a) * r, y, Math.cos(a) * r]; });
    if (!fine) continue;
    // the foot: a ring of porcelain that widens to the floor, and a hoop of blue on it
    if (i === 0) { b.color(...SHELL).sheet(nu, 4, (u, v) => { const y = v * .95, r = at(P, y) + .06 + .62 * (1 - v) * (1 - v), a = u * TAU; return [Math.sin(a) * r, y, Math.cos(a) * r]; }); b.color(...COBALT).sheet(nu, 1, (u, v) => { const y = .95 + v * .14, r = at(P, y) + .07, a = u * TAU; return [Math.sin(a) * r, y, Math.cos(a) * r]; }); }
    // a collar of porcelain round the glass every few floors, with a thin hoop of blue under it
    if (tall) for (let y = y0 + 4.8; y < y1 - 2.4; y += 7.2) {
      b.color(...SHELL).sheet(nu, 3, (u, v) => { const q = y + (v - .5) * .62, r = at(P, q) + .05 + .22 * Math.sin(v * Math.PI), a = u * TAU; return [Math.sin(a) * r, q, Math.cos(a) * r]; });
      b.color(...COBALT).sheet(nu, 1, (u, v) => { const q = y - .50 + (v - .5) * .16, r = at(P, q) + .035, a = u * TAU; return [Math.sin(a) * r, q, Math.cos(a) * r]; });
    }
    // and two hoops of blue where porcelain ends
    else if (y1 - y0 > .45) for (const q0 of [y0 + .10, y1 - .10]) { const r0 = at(P, q0); if (r0 > .5) b.color(...COBALT).sheet(nu, 1, (u, v) => { const q = q0 + (v - .5) * .07, r = at(P, q) + .03, a = u * TAU; return [Math.sin(a) * r, q, Math.cos(a) * r]; }); }
  }
  const g = b.geo(), p = g.attributes.position, o = new Float32Array(p.count * 4); for (let i = 0; i < p.count; i++) o.set([p.getX(i), p.getY(i), p.getZ(i), .37], i * 4); g.setAttribute('aO', new T.BufferAttribute(o, 4)); return g;
}
// ---- the glass: every pane is flat and a little crooked, so the sky breaks at each seam. The sky it shows is the photograph of the place
function glassM(U) {
  const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: .2, metalness: 0 });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aO; varying vec3 vW; varying vec3 vO; varying float vId;')
      .replace('#include <project_vertex>', `#include <project_vertex>
      vO=aO.xyz;
      #ifdef USE_INSTANCING
        vW=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz; vId=fract(sin(dot(instanceMatrix[3].xz,vec2(12.9898,78.233)))*43758.5453);
      #else
        vW=(modelMatrix*vec4(transformed,1.)).xyz; vId=aO.w;
      #endif`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vW; varying vec3 vO; varying float vId; uniform sampler2D tSky; uniform mat3 skyRot; uniform vec3 skyTint,skyLow,sunD,win,band; uniform float skyK,skyKnee,sunK;
      float h1(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
      vec3 skyAt(vec3 w){ vec3 n=skyRot*w; float u=atan(n.z,n.x)*.15915494+.5, e=asin(clamp(n.y,-1.,1.))*.63661977;
        vec3 v=pow(texture2D(tSky,vec2(u,clamp(e,.003,.997))).rgb,vec3(2.2)); vec3 c=v/max(1.-v,vec3(.016)); float l=dot(c,vec3(.2126,.7152,.0722)); c*=skyTint*skyK/(1.+l*skyKnee);
        float s=max(dot(w,sunD),0.); c+=vec3(1.,.86,.66)*(pow(s,1200.)*40.+pow(s,60.)*1.4)*sunK;
        c+=band*exp(-max(w.y,0.)*7.);
        float az=atan(w.x,w.z), top=.02+.10*h1(vec2(floor(az*23.),3.))*h1(vec2(floor(az*7.),5.)); float town=smoothstep(top+.05,top-.10,w.y);
        return mix(c,mix(skyLow,c,.45),town); }
      float gGl,gSeam,gA,gIa,gIh,gUh,gR1,gR2,gNear,gLine,gFl; vec3 gNw;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      { gGl=1.-step(.06,vColor.g); gA=atan(vO.x,vO.z); float fa=gA/6.28319*34., fh=vO.y/1.2; gIa=floor(fa); gIh=floor(fh); float ua=fract(fa); gUh=fract(fh); float tw=floor(vId*97.);
        // far away a pane is smaller than a point of the picture: there the glass is one calm sheet, with no seams, no lines and no single panes (they would flicker)
        gNear=1.-smoothstep(.10,.40,fwidth(fa)+fwidth(fh)); gLine=1.-smoothstep(.03,.10,fwidth(fh));
        gR1=mix(.5,h1(vec2(gIa,gIh)+tw),gNear); gR2=h1(vec2(gIa,gIh)*1.7+3.1+tw); gFl=step(.972,gR2)*gNear; gSeam=(1.-smoothstep(.0,.045,min(ua,1.-ua))*smoothstep(.0,.06,min(gUh,1.-gUh)))*gGl*gNear;
        vec3 tint=mix(vec3(.30,.37,.45),vec3(.43,.42,.39),step(.55,fract(vId*7.)))*(.97+.06*gR1);
        diffuseColor.rgb=mix(diffuseColor.rgb,mix(tint,vec3(.05,.055,.06),gSeam),gGl); }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(.26,mix(.035,.5,gSeam),gGl);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=mix(0.,.9,gGl);')
      .replace('#include <normal_fragment_maps>', `{ vec3 nw=inverseTransformDirection(normal,viewMatrix); // the panes are nearly in one sheet: the picture of the sky runs over many of them and only breaks a little at each seam. A few single panes sit crooked and flash
        float da=(((gIa+.5)/34.*6.28319-gA)*.16+(gR1-.5)*.010+gFl*.11)*gGl*gNear, c=cos(da), s=sin(da);
        nw=vec3(nw.x*c+nw.z*s,nw.y+((gR2-.5)*.008+gFl*.07)*gGl*gNear,nw.z*c-nw.x*s); gNw=normalize(nw); normal=normalize((viewMatrix*vec4(gNw,0.)).xyz); }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      { float some=step(.42,h1(vec2(gIh,floor(vId*97.)+9.))), line=smoothstep(.11,.05,gUh)*some*gLine, room=step(.95,h1(vec2(gIa,gIh)*2.9+floor(vId*97.)+5.))*(1.-gSeam)*gNear;
        float home=step(.984,h1(vec2(gIa,gIh)*2.3+floor(vId*97.)+7.))*(1.-gSeam)*gNear*(1.-sunK)*(1.-sunK);
        totalEmissiveRadiance+=(win*(line*.36+room*.26)+vec3(1.,.60,.27)*home*2.6*(.6+.4*gR1))*gGl; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.10,.06,.03),home*gGl); }`)
      .replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>
      { vec3 vd=normalize(vW-cameraPosition); radiance=skyAt(reflect(vd,gNw)); }`)
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n reflectedLight.directSpecular*=1.-gGl;');
  };
  m.customProgramCacheKey = () => 'wish2glass'; return m;
}
// ---- the towers. list: [x, z, size, kind 0..2, turn] as wish.js makes it; every seventh becomes a bottle. Then the town far away, small copies in the haze
export function towers2(scene, W, list, U) {
  // one shape for the whole town, near and far: one draw call in the picture and one in the mirror. Each point keeps its place in its own tower (aO.xyz) and the number of its tower (aO.w): the glass needs both
  const mat = W.glass2 = glassM(U), R = rng(2027), P = [], Nn = [], C = [], O = [], I = []; let n = 0;
  const add = (g, x, z, sc, t, y0, id) => { const gp = g.attributes.position, gn = g.attributes.normal, gc = g.attributes.color, ct = Math.cos(t), st = Math.sin(t);
    for (let k = 0; k < gp.count; k++) { const px = gp.getX(k), py = gp.getY(k), pz = gp.getZ(k), nx = gn.getX(k), nz = gn.getZ(k); P.push(x + (px * ct + pz * st) * sc, py * sc + y0, z + (pz * ct - px * st) * sc); Nn.push(nx * ct + nz * st, gn.getY(k), nz * ct - nx * st); C.push(gc.getX(k), gc.getY(k), gc.getZ(k)); O.push(px, py, pz, id); }
    const ix = g.index; for (let k = 0; k < ix.count; k++) I.push(ix.getX(k) + n); n += gp.count; };
  // near: the places of the old towers. Every seventh pair is a bottle
  const G1 = KINDS.map(P => towerG(P, 24, 1));
  list.forEach((q, i) => add(G1[i % 7 === 3 || i % 7 === 6 ? 3 : q[3]], q[0], q[1], q[2], q[4] || 0, 0, R()));
  // far away: 150 to 340 m, taller, so that they stand above the near ones. Not where the sun is
  const G2 = KINDS.map(P => towerG(P, 14, 0)), F = [], sunA = Math.atan2(.30, .90);
  for (let i = 0; i < 1400 && F.length < 110; i++) {
    const a = R() * TAU, r = 150 + Math.pow(R(), .8) * 190, x = Math.sin(a) * r, z = Math.cos(a) * r, sc = 1.5 + R() * 1.9 + r * .002, da = Math.abs(Math.atan2(Math.sin(a - sunA), Math.cos(a - sunA)));
    if (da < .20 || F.some(q => Math.hypot(q[0] - x, q[1] - z) < 5.2 * (q[2] + sc))) continue;
    F.push([x, z, sc]); add(G2[i % 4], x, z, sc, R() * 6, -2, R());
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(Nn, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.setAttribute('aO', new T.Float32BufferAttribute(O, 4)); g.setIndex(I);
  const e = new T.Mesh(g, mat); e.castShadow = false; e.receiveShadow = true; e.frustumCulled = false; scene.add(e); W.soft.push(e); for (const q of [...G1, ...G2]) q.dispose();
  return [e];
}
// ---- the floor: big slabs of dark polished stone in a running bond, pale veins, fine seams. A band of pale stone leads through the middle, with a line of blue porcelain on each side
const STONE = `float row=floor(w.y/1.5); vec2 p=vec2(w.x+mod(row,2.)*1.5,w.y); vec2 id=vec2(floor(p.x/3.),row); vec2 f=vec2(fract(p.x/3.)*3.,fract(p.y/1.5)*1.5); float ed=min(min(f.x,3.-f.x),min(f.y,1.5-f.y));
  float dC=length(vW-cameraPosition), aw=fwidth(w.x)+fwidth(w.y);
  float seam=(1.-smoothstep(.004,.010+aw*1.6,ed))*(1.-smoothstep(.012,.07,aw)); float r=hq(id), r2=hq(id+9.7), n=fq(w*.55+r*17.), big=fq(w*.07+3.);
  vec3 c=mix(vec3(.105,.110,.124),vec3(.150,.153,.163),r*.6+n*.4); c*=.90+.20*big;
  vec2 q=w*mix(.5,.9,r2)+vec2(r,r2)*31.; float v1=abs(fq(q*.8+fq(q*2.)*.9)-.5); float vein=smoothstep(.020+aw,.004,v1)*smoothstep(.40,.75,fq(q*.31+5.))*(1.-smoothstep(.02,.10,aw));
  c=mix(c,vec3(.40,.41,.42),vein*.5);
  float way=smoothstep(2.36,2.30,abs(w.x)), ln=smoothstep(.060+aw,.030,abs(abs(w.x)-2.42))*(1.-smoothstep(.03,.14,aw));
  c=mix(c,c*1.7+vec3(.045,.045,.043),way); c=mix(c,vec3(.022,.060,.26),ln);
  c=mix(c,vec3(.014,.015,.018),seam*.85); al=c;
  fR=mix(.045,.22,smoothstep(2.5,46.,dC))+.012*r2+.40*seam+.03*vein; fN=(vec2(r,r2)-.5)*.0022*(1.-seam);`;
export function ground2(K, scene, W, Z0, Z1) {
  for (const e of [...scene.children]) if (e.isMesh && e.material === W.floorM) { scene.remove(e); e.geometry.dispose(); const i = W.soft.indexOf(e); if (i >= 0) W.soft.splice(i, 1); }
  W.hide ||= [];
  for (const [z0, z1] of [[Z0, 150], [-130, Z1]]) { const e = floor(K.S, W, -150, 150, z0, z1, STONE, { max: 12, mix: .94 }); scene.add(e); W.soft.push(e); }
}
// ---- robots in small groups. Each group is ready for a wish that nobody has made: a ladder, a table for one, a door, three umbrellas over a stool, a stand for winners, three who polish the floor.
// They are the robots that stood about far away in the old set (no place in the rows, no violin). In the morning they walk about like all the others; umbrellas and polishers go with them
export function groups2(scene, W) {
  const C = W.crowd, F = C.P.filter(o => !o.home && !o.viol && o !== W.tom), b = new Build(); let n = 0;
  const put = (x, z, yaw, o = {}) => { const p = F[n++]; if (!p) return null; Object.assign(p, { x, z, yaw, ...o }); if (o.wL !== undefined) p.aL = o.wL; if (o.wR !== undefined) p.aR = o.wR; if (p.sol) { p.sol[0] = x; p.sol[1] = z; } return p; };
  const to = (x, z, tx, tz) => Math.atan2(tx - x, tz - z), ALU = [.60, .62, .65], WOOD = [.30, .20, .12], WHITE = [.80, .81, .80];
  // repairs: in the morning the groups walked off and left a ladder standing alone, and walking robots went straight through the table.
  // stay: the two who hold the ladder, the first at the table and the first at the door keep their place (the morning sends everybody for a walk: they are called back at once).
  // things: what stands on the ground here, as circles [x, z, radius]. A walking robot that comes into one is pushed out and slides around it
  const stay = [], things = [], keep = p => { if (p) { stay.push([p, p.x, p.z, p.yaw, p.wL, p.wR]); things.push([p.x, p.z, .26]); } return p; };
  // the ladder: two hold it, one looks up to where it ends
  { const x = -14.4, z = 9.6, H = 2.9; b.color(...ALU); for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.tube([V(x + sx * .26, 0, z + sz * .62), V(x + sx * .22, H, z + sz * .05)], .022, 6);
    for (let y = .3; y < H - .1; y += .29) { const q = mix(.62, .05, y / H), w = mix(.26, .22, y / H); b.tube([V(x - w, y, z + q), V(x + w, y, z + q)], .016, 5); } b.box(.52, .05, .16, x, H, z, 1); b.color(.75, .18, .10).box(.50, .012, .20, x, H + .03, z, 1);
    keep(put(x, z + 1.12, Math.PI, { wL: 1.05, wR: 1.05, watch: 0 })); keep(put(x, z - 1.12, 0, { wL: 1.05, wR: 1.05, watch: 0 })); things.push([x, z, .60]); put(x + .85, z - 1.5, to(x + .85, z - 1.5, x, z), { nod: -.42, watch: 0 }); }
  // the table for one, with a view over the water: laid, a chair pulled out, and four who wait to serve. It stands at the water beside the bridge, where everybody passes: the only group one can walk up to.
  // So the table, the chair and the four are solid (circles in W.solid; those of the four go with them when they walk off in the morning). North of the table the way along the rows stays free
  const wait = []; { const x = -4.7, z = 2.28; b.at(x, 0, z).color(...WHITE).turn([[.001, .765], [.50, .765], [.525, .75], [.55, .46], [.58, .40]], 28, 1, 1).color(...DARK).turn([[.26, 0], [.05, .04], [.04, .74]], 12, 1, 1);
    b.color(.86, .87, .86).turn([[.001, .772], [.13, .772], [.15, .782]], 20, 1, 1).at(x + .2, 0, z - .12).turn([[.03, .772], [.038, .80], [.042, .85], [.001, .852]], 12, 1, 1).at(x - .03, .0, z + .24).color(...COBALT).turn([[.022, .77], [.03, .775], [.012, .80], [.010, .96], [.001, .97]], 10, 1, 1);
    b.at(x + .98, 0, z + .05, -Math.PI / 2 - .3).color(...WOOD).box(.42, .035, .42, 0, .45, 0, 1).box(.42, .46, .035, 0, .72, -.20, 1); for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.box(.035, .45, .035, sx * .19, .225, sz * .19, 1); b.at();
    W.solid.push([x, z, .56], [x + .98, z + .05, .28]); things.push([x, z, .56], [x + .98, z + .05, .28]);
    for (let i = 0; i < 4; i++) { const p = put(x - 1.15 - i * .86, z + .04, Math.PI / 2, { wR: .85 }); if (p) { const c = [p.x, p.z, .30]; W.solid.push(c); wait.push([p, c]); if (!i) keep(p); } } }
  // the door: it stands alone and leads nowhere. Three queue in front of it
  { const x = -14.1, z = 17.0; b.color(...WHITE); for (const s of [-1, 1]) b.box(.09, 2.16, .13, x + s * .52, 1.08, z, 1); b.box(1.13, .09, .13, x, 2.20, z, 1); b.color(.16, .13, .10).box(.85, .02, .5, x, .01, z + .45, 1);
    b.at(x - .47, 0, z, .42).color(.045, .10, .36).box(.93, 2.08, .045, .465, 1.06, 0, 1).color(.02, .05, .20).box(.62, .62, .052, .465, 1.55, 0, 1).box(.62, .80, .052, .465, .68, 0, 1).color(.78, .58, .18).box(.03, .03, .13, .84, 1.05, 0, 1); b.at();
    for (let i = 0; i < 3; i++) { const p = put(x + .08, z + 1.15 + i * 1.05, Math.PI, i ? {} : { wR: .95 }); if (!i) keep(p); } things.push([x, z, .58]); }
  // three umbrellas over a stool, in case somebody sits there, in case it rains
  const um = []; { const x = 14.5, z = 10.4; b.at(x, 0, z).color(...WOOD).turn([[.001, .44], [.17, .44], [.18, .42], [.16, .40], [.001, .40]], 18, 1, 1); for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + .5; b.tube([V(Math.sin(a) * .10, .40, Math.cos(a) * .10), V(Math.sin(a) * .20, 0, Math.cos(a) * .20)], .016, 6); } b.at(); things.push([x, z, .22]);
    for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + 1.0, px = x + Math.sin(a) * .90, pz = z + Math.cos(a) * .90, p = put(px, pz, to(px, pz, x, z), { wR: 1.0, watch: 0 }); if (p) um.push(p); } }
  // the stand for winners, and five who are ready to clap
  { const x = -5.5, z = 27.0; b.color(...WHITE); [[0, .62], [-.78, .42], [.78, .26]].forEach(([dx, h], i) => { b.box(.76, h, .70, x + dx, h / 2, z, 1); b.color(...COBALT).box(.77, .035, .71, x + dx, h - .07, z, 1).color(...WHITE); void i; things.push([x + dx, z, .52]); });
    for (let i = 0; i < 5; i++) { const t = (i - 2) * .40, px = x + Math.sin(t) * 2.5, pz = z + Math.cos(t) * 2.5; put(px, pz, to(px, pz, x, z - 3), { wL: 1.05, wR: 1.05 }); } }
  // three who polish the floor, every night
  const po = []; for (let i = 0; i < 3; i++) { const p = put(3.3 + i * 1.15, 25.0 + i * 1.05, -Math.PI / 2, { wR: .55, watch: 0 }); if (p) po.push(p); }
  const e = b.mesh(new T.MeshStandardMaterial({ vertexColors: true, roughness: .42, metalness: .05, side: T.DoubleSide })); scene.add(e); W.soft.push(e);
  // what they carry goes with them
  const u = new Build(); u.color(.10, .09, .09).tube([V(0, -.10, 0), V(0, .95, 0)], .011, 6).color(1, 1, 1).sheet(24, 6, (s, v) => { const a = s * TAU, r = v * .62 * (1 - .06 * Math.abs(Math.sin(a * 4)) * v); return [Math.sin(a) * r, .95 - .25 * v * v, Math.cos(a) * r]; });
  const q = new Build(); q.color(...ALU).tube([V(-.22, .74, .50), V(-.16, .10, .96)], .014, 6).color(...DARK).at(-.16, 0, .98).turn([[.27, .0], [.27, .05], [.10, .09], [.001, .10]], 20, 1, 1).color(.72, .70, .62).turn([[.285, .0], [.285, .018]], 20, 1, 1); q.at();
  const hm = new T.MeshStandardMaterial({ vertexColors: true, roughness: .5, side: T.DoubleSide }), mu = new T.InstancedMesh(u.geo(), hm, Math.max(1, um.length)), mp = new T.InstancedMesh(q.geo(), hm, Math.max(1, po.length)), M = new T.Matrix4(), col = new T.Color();
  [[.05, .12, .42], [.78, .78, .76], [.50, .09, .07]].forEach((c, i) => { if (i < um.length) mu.setColorAt(i, col.setRGB(...c)); }); for (let i = 0; i < po.length; i++) mp.setColorAt(i, col.setRGB(1, 1, 1));
  for (const m of [mu, mp]) { m.castShadow = m === mu; m.frustumCulled = false; scene.add(m); W.soft.push(m); }
  W.up.push((t, dt = 1 / 60) => {
    for (const [p, x, z, yaw, wL, wR] of stay) if (p.to?.then) { p.to = null; p.v = 0; Object.assign(p, { x, z, yaw, wL, wR }); }
    for (const o of C.P) { const g = o.to; if (!g) continue; for (const c of things) { const r = c[2] + .30; if (Math.abs(o.x - c[0]) > r || Math.abs(o.z - c[1]) > r) continue; const gx = g.x - c[0], gz = g.z - c[1], gd = Math.hypot(gx, gz); if (gd < r + .15) { g.x = c[0] + (gd > .01 ? gx / gd : 1) * (r + .2); g.z = c[1] + (gd > .01 ? gz / gd : 0) * (r + .2); }
        const dx = o.x - c[0], dz = o.z - c[1], d = Math.hypot(dx, dz); if (d >= r || d < 1e-3) continue; const s = -dz * (g.x - o.x) + dx * (g.z - o.z) >= 0 ? 1 : -1, k = (r - d) / d, sl = Math.min(.04, dt * 1.4); o.x += dx * k - dz / d * s * sl; o.z += dz * k + dx / d * s * sl; } }
    for (const [p, c] of wait) { c[0] = p.x; c[1] = p.z; }
    um.forEach((o, i) => { const a = o.aR, s = Math.sin(o.yaw), c = Math.cos(o.yaw), f = Math.sin(a) * .60 + .20, h = 1.16 - Math.cos(a) * .60, k = o.on ? 1 : 1e-4; M.makeRotationY(o.yaw).scale(V(k, k, k)).setPosition(o.x - c * .22 + s * f, o.y + h * o.k + .05, o.z + s * .22 + c * f); mu.setMatrixAt(i, M); });
    po.forEach((o, i) => { const k = o.on ? 1 : 1e-4; M.makeRotationY(o.yaw).scale(V(k, k, k)).setPosition(o.x, o.y, o.z); mp.setMatrixAt(i, M); });
    mu.instanceMatrix.needsUpdate = mp.instanceMatrix.needsUpdate = true;
  });
  return [e, mu, mp];
}
// ---- everything together. Called by wish.js after K.done(); gives back the place
// ---- the garden: grass with height in two greens, thin where feet go (along the path, in front of the bench), and flowers in groups. All of it is soft: one walks through it
export function garden2(scene, W) {
  const spot = R => { const a = R() * TAU, r = 10.85 * Math.sqrt(R()), x = Math.sin(a) * r, z = -16.2 + Math.cos(a) * r; return [x, z]; };
  const house = (x, z) => Math.abs(x) < 4.9 && z < -18.15, path = (x, z) => z > -15.5 ? Math.abs(x - .2) - .78 : Math.hypot(x - .2, z + 15.5) - .78, feet = (x, z) => Math.min(path(x, z), Math.hypot(x + 3.6, z + 12.75) - .45, Math.hypot(x + 5.35, z + 13.7) - .3);
  const patch = (x, z) => Math.sin(x * .83 + 1.3) * Math.cos(z * .71 - .4) + .5 * Math.sin(x * 2.1 - z * 1.7);
  const lay = (R, dark) => { const [x, z] = spot(R); if (house(x, z)) return null; const d = feet(x, z); if (d < 0 || (d < .7 && R() > d / .7)) return null; const p = patch(x, z); if (dark ? p < .15 : p > .55) return null; return [x, z, (d < .7 ? .55 + .45 * d / .7 : 1) * (dark ? 1.25 : 1)]; };
  const a = tufts(scene, W, { n: 2700, seed: 412, H: () => .018, size: [.06, .15], tint: [.165, .265, .060], wind: .06, at: R => lay(R, 0) });
  const b = tufts(scene, W, { n: 1500, seed: 77, H: () => .018, size: [.07, .19], tint: [.070, .150, .050], wind: .08, at: R => lay(R, 1) });
  // the flat lawn under the grass is a little darker and less yellow, so that the tufts do not stand on it as dark spots
  { const lawn = scene.children.find(e => e.isMesh && e.geometry?.type === 'CircleGeometry'); lawn?.material.color.setRGB(.66, .70, .58); }
  // flowers: one small shape, in six groups of one colour each
  const f = new Build(); f.color(.10, .24, .07).tube([V(0, 0, 0), V(.008, .06, .003), V(0, .115, 0)], .004, 4).color(1, 1, 1); for (let i = 0; i < 5; i++) { const q = i / 5 * TAU; f.at(Math.sin(q) * .026, .118, Math.cos(q) * .026, q).turn([[.001, .005], [.022, .0], [.001, -.002]], 6, 1, 1); } f.at(0, .122, 0).color(1.0, .78, .20).turn([[.001, .008], [.013, .0]], 6, 1, 1); f.at();
  const G = [[-6.3, -11.4, [1, 1, 1], 44], [3.5, -9.5, [1.0, .80, .22], 36], [6.0, -15.9, [.30, .42, 1.0], 40], [-2.3, -17.1, [1.0, .45, .55], 32], [-7.6, -14.9, [1, 1, 1], 28], [2.7, -12.9, [1.0, .80, .22], 28], [-4.6, -9.0, [.30, .42, 1.0], 34]];
  const R = rng(5150), n = G.reduce((q, g) => q + g[3], 0), e = new T.InstancedMesh(f.geo(), new T.MeshStandardMaterial({ vertexColors: true, roughness: .7, side: T.DoubleSide }), n), M = new T.Matrix4(), col = new T.Color(); let k = 0;
  for (const [cx, cz, c, m] of G) for (let i = 0; i < m; i++) { const q = R() * TAU, r = Math.pow(R(), .8) * .95, x = cx + Math.sin(q) * r, z = cz + Math.cos(q) * r, sc = .8 + R() * .7; M.makeRotationY(R() * TAU).scale(V(sc, sc, sc)).setPosition(x, .018, z); e.setMatrixAt(k, M); e.setColorAt(k++, col.setRGB(c[0] * (.85 + R() * .3), c[1] * (.85 + R() * .3), c[2])); }
  e.castShadow = false; e.receiveShadow = true; e.frustumCulled = false; scene.add(e); W.soft.push(e);
  return [a, b, e];
}
// ---- the canal: the shared water (water2.js) instead of the flat sheet. Calm, dark, and it shows the towers upside down
export function canal2(scene, W, K, Z0, Z1, SUN) {
  const old = scene.children.find(e => e.isMesh && e.material?.isMeshPhysicalMaterial && Math.abs(e.position.y + .42) < .02); if (!old) return null;
  const sea = water2(scene, W, { level: -.42, bed: () => -1.7, box: [-40, 40, Z1, Z0], at: [0, (Z0 + Z1) / 2], size: [300, Z0 - Z1], span: [Z1, Z0], to: [0, -1], sun: SUN, gu: K.S.gu, calm: 1, nx: 60, nz: 10, waves: .18, glitter: .5, clear: .5, deep: [.020, .040, .060], shallow: [.035, .065, .080], bedC: [.10, .11, .12], k: .6 });
  old.visible = false; return sea;
}
export async function city2({ K, scene, W, D, Z0, Z1, SUN }) {
  const grey = new T.DataTexture(new Uint8Array([128, 128, 128, 255]), 1, 1); grey.needsUpdate = true;
  const U = W.U2 = { tSky: { value: grey }, skyRot: { value: new T.Matrix3() }, skyTint: { value: new T.Vector3(1, 1, 1) }, skyLow: { value: new T.Vector3(.1, .1, .1) }, sunD: { value: SUN.clone().normalize() }, win: { value: W.win.color }, skyK: { value: .3 }, skyKnee: { value: .5 }, sunK: { value: 0 }, band: { value: new T.Vector3() } };
  const keep = new Set(towers2(scene, W, W.L2 || [], U));
  ground2(K, scene, W, Z0, Z1);
  keep.add(groups2(scene, W)[0]);
  garden2(scene, W);
  try { canal2(scene, W, K, Z0, Z1, SUN); } catch (e) { console.warn('wish2: the old water stays', e); }
  try { clutter2('wish', { scene, W }); } catch (e) { console.warn('wish2: the small things were not made', e); }
  // the mirror of the floor shows the sky, the towers, the robots, Noon, the ship, the planet and the hero. Everything else is left out of it for this one pass (it stands on grass, is under the water, or is too small to count).
  // Never put these things into W.hide: the mirror switches everything in that list ON again afterwards, also what the story keeps hidden
  { const n = W.crowd.P.length, off = [], r0 = W.reflect, stay = e => e.isLight || keep.has(e) || e.renderOrder === -1 || e === W.noon?.root || e === W.lum || e === W.planet || e === W.eyeP?.root || (e.isInstancedMesh && e.count === n);
    W.reflect = cam => { off.length = 0; for (const e of scene.children) if (e.visible && !stay(e)) { e.visible = false; off.push(e); } r0(cam); for (const e of off) e.visible = true; }; }
  // the light: the sky of the photograph follows the dawn, and the glass shows the same sky
  const A = AIR2, v3 = (t, a, b, d) => t.set(mix(a[0], b[0], d), mix(a[1], b[1], d), mix(a[2], b[2], d));
  const dawn2 = () => { const d = smooth(0, 1, clamp(W.dawn)), L = scene.userData.look2, su = L && typeof L === 'object' ? L.sky?.material?.uniforms : null, k = mix(A.k[0], A.k[1], d), see = mix(A.see[0], A.see[1], d);
    v3(U.skyTint.value, A.tintN, A.tintD, d); v3(U.skyLow.value, A.lowN, A.lowD, d); v3(U.band.value, A.bandN, A.bandD, d); W.sun.color.setRGB(mix(A.sunN[0], A.sunD[0], d), mix(A.sunN[1], A.sunD[1], d), mix(A.sunN[2], A.sunD[2], d)); U.skyK.value = k; U.skyKnee.value = mix(A.knee[0], A.knee[1], d); U.sunK.value = d;
    if (su?.tSky && !su.band) { const sm = L.sky.material; su.band = U.band; sm.fragmentShader = sm.fragmentShader.replace('uniform vec3 tint,low,sun;', 'uniform vec3 tint,low,sun,band;').replace('c=mix(c,low,smoothstep', 'c+=band*exp(-max(w.y,0.)*7.); c=mix(c,low,smoothstep'); sm.needsUpdate = true; }
    if (su?.tSky) { U.tSky.value = su.tSky.value; U.skyRot.value.copy(su.rot.value); su.k.value = k; su.knee.value = U.skyKnee.value; su.see.value = see; su.halo.value = mix(A.halo[0], A.halo[1], d); su.tint.value.copy(U.skyTint.value); su.low.value.copy(U.skyLow.value); }
    if (L && typeof L === 'object') L.id = W.dawn > .5 ? 'wish_am' : 'wish'; };
  const a0 = W.applyDawn; W.applyDawn = () => { a0(); dawn2(); }; const bake = D.bake; D.bake = (...a) => { dawn2(); return bake.apply(D, a); }; dawn2();
  return D;
}
