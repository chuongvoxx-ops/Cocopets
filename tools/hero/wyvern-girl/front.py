"""her face as it is seen from the front, out of the user's own model: colours for the smooth skin round her eyes (n1 took the sculpted rims away)"""
from lib import *
V,T,FV,FT=tripo();G=game(V);k=(np.abs(G[:,1])<.20)&(G[:,2]>1.2)&(G[:,2]<1.5)&(G[:,0]>.0);f=k[FV].all(1);m=rmi(G,FV[f]);tc=texcol(T,FT[f]);S=6000;ys=np.arange(-.115,.125,1/S);zs=np.arange(1.265,1.395,1/S);Y,Z=np.meshgrid(ys,zs);o=np.c_[np.full(Y.size,1.),Y.ravel(),Z.ravel()];im=np.zeros((Y.size,3),np.float32);xx=np.zeros(Y.size,np.float32)
loc,ir,it=m.intersects_location(o,np.tile([-1.,0,0],(len(o),1)),multiple_hits=False);b=np.nan_to_num(trimesh.triangles.points_to_barycentric(m.mesh.triangles[it],loc),nan=1/3);im[ir]=tc(it,b);xx[ir]=loc[:,0]
np.savez('/tmp/w-goon/front.npz',im=im.reshape(*Y.shape,3),x=xx.reshape(Y.shape),y0=ys[0],z0=zs[0],S=S);Image.fromarray((im.reshape(*Y.shape,3)[::-1,::-1]*255).astype(np.uint8)).save('/tmp/w-goon/front.png')
