import sys;sys.argv=['x','/tmp/w-boy5/high.npz']
from look import *
d=np.load('/tmp/w-boy5/high.npz');P,F,C,uv=d['P'].astype(float),d['F'],d['C'].astype(float),d['uv'];M=rmi(P,F);col=mkcol(F,C,uv)
L=[shot(M,None,col,np.radians(y),np.radians(p),c=(0,0,1.45),h=.62,W=640,H=640) for y,p in((180,0),(150,20),(215,10),(180,45),(100,10),(260,10))]
o=Image.new('RGB',(1920,1280));[o.paste(i,(k%3*640,k//3*640)) for k,i in enumerate(L)];o.save('/tmp/w-boy5/back.jpg',quality=90)
