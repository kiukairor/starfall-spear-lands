import sys,glob
from PIL import Image
o,c=sys.argv[1],int(sys.argv[2]); f=sys.argv[3:]
w=1920//c; h=w*9//16; s=Image.new('RGB',(1920,((len(f)+c-1)//c)*h))
for i,q in enumerate(f): s.paste(Image.open(q).convert('RGB').resize((w,h)),((i%c)*w,(i//c)*h))
s.save(o)
