import sys;sys.argv=['x','/tmp/w-boy5/high.npz']
from look import *
import cv2
d=np.load('/tmp/w-boy5/high.npz');P,F,C,uv=d['P'].astype(float),d['F'],d['C'].astype(float),d['uv'];nm=[str(x) for x in d['names']];k=np.isin(d['l'][F[:,0]],[nm.index(q) for q in('head',)])&(P[F][:,:,2].min(1)>1.2)&(P[F][:,:,0].min(1)>0);F=F[k];uv=uv[k];M=rmi(P,F);col=mkcol(F,C,uv)
W,H=1400,720;u,v=np.meshgrid(np.arange(W)+.5,np.arange(H)+.5);o=np.c_[np.full(W*H,3.),u.ravel()/5000-.14,1.402-v.ravel()/5000];loc,ir,it=M.intersects_location(o,np.tile([-1.,0,0],(W*H,1)),multiple_hits=False);b=np.nan_to_num(trimesh.triangles.points_to_barycentric(M.mesh.triangles[it],loc),nan=1/3);im=np.zeros((W*H,3));im[ir]=col(it,b);im=(im.reshape(H,W,3)*255).astype(np.uint8)[...,::-1].copy();x=np.full(W*H,np.nan);x[ir]=loc[:,0];np.save('/tmp/w-boy5/fx.npy',x.reshape(H,W))
for q in range(0,1400,100):cv2.line(im,(q,0),(q,8),(0,255,0),1);cv2.putText(im,str(q),(q+2,18),0,.4,(0,255,0),1)
for q in range(0,720,100):cv2.line(im,(0,q),(8,q),(0,255,0),1);cv2.putText(im,str(q),(10,q+5),0,.4,(0,255,0),1)
cv2.imwrite('/tmp/w-boy5/face.png',im);X=x.reshape(H,W);print('depth of her face',X[420,[300,450,700,900,1100]].round(3),X[200,[300,450,700]].round(3))
