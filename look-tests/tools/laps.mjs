import { Race, TUNE } from '../tokyo/drive.js';
import { at, HALF, N } from '../tokyo/route.js';
const cl=(x,a,b)=>Math.max(a,Math.min(b,x)), wr=a=>Math.atan2(Math.sin(a),Math.cos(a));
function run(kind,seed){let hits=0,walls=0,slides=0,late=0;const r=new Race({wall(){walls++},crash(){hits++},slideDone(){slides++}});let t=0,nan=0,cost=0;
 while(!r.done&&t<150){const m=r.me;let l=3.4+Math.sin(seed+t*.2)*.6;for(const c of r.cars){const d=c.s-m.s;if(d>-2&&d<m.v*(c.d<0?2.2:1.3)+6&&Math.abs(c.l-l)<2.6)l=c.l+(c.l>0?(c.l>3.5?-3.2:3.2):3.2)}l=cl(l,-5.8,5.8);const k=at(Math.min(N-14,m.s+m.v*.45)).k;const L=6+m.v*.5,p=at(Math.min(N-4,m.s+L),l);const e=wr(Math.atan2(p.x-m.x,p.z-m.z)-m.dir);let steer=cl(e*3.2,-1,1);const inp={steer,gas:1,brake:0,slide:0,boost:0};
  if(kind==='slide'){inp.slide=Math.abs(k)>.010&&Math.abs(steer)>.15?1:0;inp.boost=Math.abs(k)<.006&&m.boost>.15?1:0}
  if(kind==='boost')inp.boost=Math.abs(k)<.006&&m.boost>.15?1:0;
  if(kind==='gas')inp.steer=0;if(kind==='none')inp.gas=0,inp.steer=0;
  const a=performance.now();r.tick(1/60,inp,true);cost+=performance.now()-a;t+=1/60;if(!isFinite(m.x+m.v+m.s))nan=1}
 return `${kind} seed${seed}: ${r.done===1?'FINISH':'late'} ${r.t.toFixed(1)}s at ${Math.round(r.me.s)}m walls ${walls} crashes ${hits} slides ${slides} nan ${nan} ms/tick ${(cost/(t*60)).toFixed(3)}`}
for(const k of['slide','boost','plain','gas','none'])for(const s of[1,3])console.log(run(k,s));
