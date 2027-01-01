"""Makes the picture of mountain-photo.js old: rubbed faces, scratches, damp, a line of gold on the headphones. OUT: folder of photo.png and photo.json"""
import json, os, numpy as np
OUT = os.environ.get('OUT', '.'); HERE = os.path.dirname(os.path.abspath(__file__))
from PIL import Image, ImageFilter, ImageDraw
rng=np.random.default_rng(7); im=Image.open(OUT + '/photo.png').convert('RGB'); W,H=im.size; d=json.load(open(OUT + '/photo.json')); px=lambda p:((p[0]+.5)*W,(.5-p[1])*H)
def nz(n,seed):
    r=np.random.default_rng(seed); a=np.zeros((H,W))
    for k in (4,9,20,45):
        a+=np.asarray(Image.fromarray((r.random((int(H/W*k*n)+2,k*n+2))*255).astype('uint8')).resize((W,H),Image.BICUBIC),float)/255/ (1+k/9)
    a-=a.min(); return a/a.max()
A=np.asarray(im,float)
def smear(A,c,rx,ry,ang,seed,pale):
    B=Image.fromarray(A.astype('uint8')); x,y=c; m=np.zeros((H,W)); Y,X=np.mgrid[0:H,0:W]; dx=(X-x)*np.cos(ang)+(Y-y)*np.sin(ang); dy=-(X-x)*np.sin(ang)+(Y-y)*np.cos(ang)
    n=nz(3,seed); r=np.sqrt((dx/rx)**2+(dy/ry)**2)+(n-.5)*.9; m=np.clip((1.05-r)/.35,0,1)
    # wiped with a thumb: blur along the stroke
    R=B.rotate(np.degrees(ang),center=c,resample=Image.BICUBIC); a=np.asarray(R,float); k=61; cs=np.cumsum(np.pad(a,((0,0),(k,0),(0,0)),'edge'),1); b=(cs[:,k:]-cs[:,:-k])/k; b=np.roll(b,-k//2,1); b=np.asarray(Image.fromarray(b.astype('uint8')).filter(ImageFilter.GaussianBlur(7)).rotate(-np.degrees(ang),center=c,resample=Image.BICUBIC),float)
    s=nz(14,seed+50); b=b*(1-pale*(.5+.5*s))[...,None]+np.array([214,203,180])*(pale*(.5+.5*s))[...,None]; return A*(1-m[...,None])+b*m[...,None]
for i,h in enumerate(d['heads']): x,y=px(h); A=smear(A,(x,y),50,40,[.3,-.4,.2,.5,-.25][i],i+3,.62)
# the boy has moved
x,y=px(d['boy']); Y,X=np.mgrid[0:H,0:W]; m=np.clip((1.0-np.sqrt(((X-x)/36)**2+((Y-y-4)/44)**2))/.3,0,1)[...,None]
a=A; k=33; cs=np.cumsum(np.pad(a,((0,0),(k,0),(0,0)),'edge'),1); b=np.roll((cs[:,k:]-cs[:,:-k])/k,-k//2,1); b=np.asarray(Image.fromarray(b.astype('uint8')).filter(ImageFilter.GaussianBlur(4)),float); A=A*(1-m)+b*m
A=np.asarray(Image.fromarray(A.clip(0,255).astype('uint8')).filter(ImageFilter.GaussianBlur(1.0)),float)/255
l=(A@np.array([.3,.59,.11]))[...,None]; A=l+(A-l)*.62; A=.10+A*.80; A=A*np.array([1.04,.97,.82])+np.array([.035,.012,0]); g=rng.normal(0,.030,(H,W)); g=np.asarray(Image.fromarray(((g+.2)*600).clip(0,255).astype('uint8')).filter(ImageFilter.GaussianBlur(.8)),float)/600-.2; A+=g[...,None]
v=((X/W-.5)**2+(Y/H-.5)**2); A*=(1-.35*v)[...,None]
n=nz(3,99); st=np.clip((n-.62)/.1,0,1)*np.clip((X/W-.55)*2+(Y/H-.6)*2.4,0,1); ring=np.exp(-((n-.62)/.018)**2)*np.clip((X/W-.55)*2+(Y/H-.6)*2.4,0,1); A=A*(1-.16*st-.28*ring)[...,None]+np.array([.05,.03,0])*st[...,None]
I=Image.fromarray((A.clip(0,1)*255).astype('uint8')); D=ImageDraw.Draw(I,'RGBA')
for _ in range(46):
    x,y=rng.random()*W,rng.random()*H; L=rng.random()**2*150+6; a=rng.normal(1.4,.5); D.line([x,y,x+np.cos(a)*L,y+np.sin(a)*L],fill=(245,238,220,int(60+rng.random()*110)),width=1)
cx=W*.29; pts=[(cx+rng.normal(0,2.2)+(j/40)*30,j/40*H) for j in range(41)]; D.line(pts,fill=(246,240,224,170),width=3); D.line([(q[0]+3,q[1]) for q in pts],fill=(70,50,30,70),width=2)
# the line of gold goes with the head: a smaller hero sits lower (b0: where the head of the boy is)
bx,by=px(d['boy']); b0=px([0.05579598371819299,-0.16058753910371967]); g0=[(x+bx-b0[0],y+by-b0[1]) for x,y in [(740,650),(743,637),(749,627),(757,620),(766,616)]]; D.line(g0,fill=(110,66,14,170),width=5); D.line(g0,fill=(236,172,62,255),width=3)
B=34; F=Image.new('L',(W,H),255); ImageDraw.Draw(F).rounded_rectangle([B,B,W-B,H-B],6,fill=0); paper=np.array([222,211,186])*(0.92+.10*nz(6,5))[...,None]; I=Image.composite(Image.fromarray(paper.clip(0,255).astype('uint8')),I,F.filter(ImageFilter.GaussianBlur(1)))
I.save(os.path.join(HERE, '..', '..', 'limoges', 'data', 'mountain-photo' + ('-' + os.environ['HERO'] if os.environ.get('HERO') else '') + '.jpg'),quality=82); 
