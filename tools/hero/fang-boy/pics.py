"""her menu pictures out of our own studio (tests/_dragoon-new.sh, film `pose`, floor clear): python3 pics.py <scratch> [--write]"""
import sys,json,subprocess,os,io
import numpy as np
from PIL import Image
D=sys.argv[1];R='/home/claude/wt-hero/';PX,W,H,FOOT=800,1900,1800,.960
arg=dict(look='b3',cols=1,px=PX,W=W,H=H,foot=FOOT,floor='clear',ink=.45,cells=[dict(act='pose',u=1,yaw=1.30,pitch=6)]);subprocess.run(['env','NEW=b3',R+'tests/_dragoon-new.sh',D+'/pic.png',json.dumps(arg)],check=True,stdout=None,stderr=None)
im=Image.open(D+'/pic-a.png').convert('RGBA');a=np.array(im.getchannel('A'));ys,xs=np.where(a>10);f=im.crop((max(0,xs.min()-6),max(0,ys.min()-6),xs.max()+7,ys.max()+7));print('box',xs.min(),xs.max(),ys.min(),ys.max());s=1000/f.height;f=f.resize((round(f.width*s),1000),Image.LANCZOS)
x,y,r=W//2+14,round(H*FOOT-1.36*PX),round(.345*PX);n=384;q=Image.new('RGBA',(2*r,2*r));q.paste(im,(r-x,r-y));q=q.resize((n,n),Image.LANCZOS);yy,xx=np.mgrid[0:n,0:n]/(n-1.);d=np.clip(np.hypot(xx-.42,yy-.38)/.85,0,1)[...,None];c=np.array((48,100,176))*(1-d)+np.array((10,24,62))*d;bg=Image.fromarray(np.dstack([c,np.full((n,n),255)]).astype(np.uint8),'RGBA');bg.alpha_composite(q);fc=bg.convert('RGB').resize((192,192),Image.LANCZOS)
old=Image.open(R+'assets/hero/dragoon-b3.webp').convert('RGBA');of=Image.open(R+'assets/hero/dragoon-face-b3.webp').convert('RGB')
A=Image.new('RGBA',(2500,1040),(30,36,66,255));A.alpha_composite(old,(0,20));A.alpha_composite(f,(1150,20));A.paste(of.resize((384,384)),(820,30)) if 0 else None;A.paste(fc,(2290,20));A.convert('RGB').save(D+'/pics.jpg',quality=92)
if '--write' in sys.argv:
    f.save(R+'assets/hero/dragoon-b3.webp',quality=86,alpha_quality=88,method=6);fc.save(R+'assets/hero/dragoon-face-b3.webp',quality=88,method=6)
print(f.size,old.size)
