import json,numpy as np,math
from PIL import Image,ImageDraw
H=np.fromfile('/tmp/h.bin',dtype='f4').reshape(1025,1025)
S=2400;im=np.zeros((1025,1025,3),'u1')
gx=np.gradient(H)[1]/8;sh=np.clip(0.75-gx*1.2,0.3,1.2)
land=H>0
im[land]=np.stack([np.clip((110+H[land]*.25)*sh[land],0,255),np.clip((130+H[land]*.1)*sh[land],0,255),np.clip((85+H[land]*.3)*sh[land],0,255)],-1)
im[~land]=np.stack([30+0*H[~land],np.clip(110+H[~land]*2,40,140),np.clip(150+H[~land]*1.5,80,190)],-1)
I=Image.fromarray(im).resize((S,S),Image.BILINEAR);d=ImageDraw.Draw(I);w=json.load(open('/tmp/w.json'));k=S/8192
P=lambda x,z:((x+4096)*k,(z+4096)*k)
for i in range(0,len(w['t']),2):
  x,y=P(w['t'][i],w['t'][i+1]);d.point((x,y),(40,80,40))
col=dict(motorway=((240,170,60),6),main=((255,255,255),4),street=((225,225,225),2),country=((250,235,160),3),track=((190,160,110),2))
for a,b,c,br in w['e']:
  d.line([P(w['nx'][a],w['nz'][a]),P(w['nx'][b],w['nz'][b])],fill=(255,0,0) if br else col[c][0],width=max(1,col[c][1]-1))
for x,z,ww,dd,r,t in w['b']:
  c,s=math.cos(r),math.sin(r);p=[P(x+u*c+v*s,z-u*s+v*c) for u,v in((-ww/2,-dd/2),(ww/2,-dd/2),(ww/2,dd/2),(-ww/2,dd/2))];d.polygon(p,fill=(90,70,70) if len(t)<14 else (200,0,0))
for s in w['s']: x,y=P(s['x'],s['z']);d.ellipse((x-4,y-4,x+4,y+4),fill=(255,0,255))
I.save('shots/map.png');I.crop((900,1000,1800,1800)).resize((1800,1600)).save('shots/map2.png')
