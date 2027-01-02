import sys;sys.argv=['x','/tmp/w-boy5/high.npz']
from look import *
d=np.load('/tmp/w-boy5/high.npz');P,F,C,uv=d['P'].astype(float),d['F'],d['C'].astype(float),d['uv'];M=rmi(P,F);col=mkcol(F,C,uv)
L=[shot(M,None,col,np.radians(y),np.radians(p),c=c_,h=h,W=480,H=480) for y,p,c_,h in[(a,b,(.04,s*.34,.77),.26) for s in(1,-1) for a,b in((s*30,0),(s*100,0),(s*-30,10),(s*170,10))]+[(180,0,(0,0,1.45),.62),(150,20,(0,0,1.45),.62),(90,0,(0,.0,1.45),.62),(0,0,(0,.0,1.06),.5),(0,0,(0,.3,1.05),1.85),(90,0,(0,0,.95),1.85),(180,0,(0,.3,1.05),1.85),(180,0,(0,.0,1.06),.5)]]
o=Image.new('RGB',(1920,1920));[o.paste(i,(k%4*480,k//4*480)) for k,i in enumerate(L)];o.save('/tmp/w-boy5/hands.jpg',quality=90)
