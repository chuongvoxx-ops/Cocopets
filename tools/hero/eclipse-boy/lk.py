import sys
from look import *
P,F,C,l,uv,nm=load(sys.argv[1] if len(sys.argv)>1 else '/tmp/w-boy5/st2.npz');col=mkcol(F,C,uv);M=rmi(P,F);c=(0,0,.9)
V=[(0,0,c,1.84),(90,0,c,1.84),(180,0,c,1.84),(-90,0,c,1.84),(0,0,(0,.18,1.0),.5),(90,0,(0,.18,1.0),.5),(180,0,(0,.18,1.0),.5),(-35,20,(0,0,1.1),.6)]
ims=[]
for y,p,c,h in V:i=shot(M,None,col,np.radians(y),np.radians(p),c=c,h=h,W=560,H=700);ims.append(grid(i,np.radians(y),c,h,.1 if h>1 else .05) if p==0 else i)
o=Image.new('RGB',(2240,1400));[o.paste(i,(k%4*560,k//4*700)) for k,i in enumerate(ims)];o.save('/tmp/w-boy5/look.jpg',quality=90)
