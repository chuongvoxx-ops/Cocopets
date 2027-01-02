import sys,ast
from look import *
import hand
P,F,C,l,uv,nm=load('/tmp/w-boy5/st1.npz');col0=None;k=l==nm.index('handR');f=F[k[F].all(1)];u=uv[k[F].all(1)]
kw=ast.literal_eval(sys.argv[1]) if len(sys.argv)>1 else {}
q=P.copy();q[k]=hand.close(P[k],**kw);o=hand.bar();n=24;t=np.arange(n)/n*2*np.pi
ring=lambda x:np.c_[np.full(n,x),o[1]+hand.HR*np.cos(t),o[2]+hand.HR*np.sin(t)];b=np.r_[ring(-.05),ring(.20)];i=np.arange(n);bf=np.r_[np.c_[i,i+n,(i+1)%n],np.c_[(i+1)%n,i+n,(i+1)%n+n]]
V=np.r_[q,b];G=np.r_[f,bf+len(q)];CC=np.r_[C,np.tile([.9,.8,.1],(2*n,1))];U=np.r_[u,np.full((len(bf),3),-1)];M=rmi(V,G);col=mkcol(G,CC,U);c=(.06,.64,1.085)
th=q[k][(P[k][:,0]>.122)];print('thumb was',P[k][P[k][:,0]>.122].min(0).round(3),P[k][P[k][:,0]>.122].max(0).round(3),'now',th.min(0).round(3),th.max(0).round(3))
A=[shot(M,None,col,np.radians(y),np.radians(p),c=c,h=.19,W=480,H=480) for y,p in((90,0),(0,0),(60,-35),(0,-80),(0,80),(-60,-20),(40,30),(150,10))]
im=Image.new('RGB',(1920,960));[im.paste(a,(j%4*480,j//4*480)) for j,a in enumerate(A)];im.save('/tmp/w-boy5/hand.jpg',quality=90)
