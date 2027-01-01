import sys
from PIL import Image
fs=sys.argv[2:];ims=[Image.open(f) for f in fs];w,h=ims[0].size
c=2 if len(ims)>1 else 1;r=(len(ims)+c-1)//c
S=Image.new('RGB',(w*c,h*r))
for i,m in enumerate(ims): S.paste(m,((i%c)*w,(i//c)*h))
if S.size[0]>2000: S=S.resize((2000,int(S.size[1]*2000/S.size[0])),Image.LANCZOS)
S.save(sys.argv[1],quality=88)
