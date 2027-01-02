"""rank V, the boy: his six blades and the loose feathers are shells of their own: taken from the body before all else. m.npz: the body (with the broken halo), bl.npz: the blades (top, middle, low of the right side y+, then of the left)"""
import numpy as np, scipy.sparse as sp
from scipy.sparse.csgraph import connected_components as cc
from lib import game
d=np.load('/tmp/w-boy5/m.npz');V,T,FV,FT=d['V'],d['T'],d['FV'],d['FT'];G=game(V.astype(float))
u,ix,w=np.unique(np.round(V.astype(float)*1e6).astype(np.int64),axis=0,return_index=True,return_inverse=True);F=w.ravel()[FV];P=G[ix];n=len(u);k,lab=cc(sp.coo_matrix((np.ones(2*len(F)),(np.r_[F[:,0],F[:,1]],np.r_[F[:,1],F[:,2]])),(n,n)),False);c=np.bincount(lab);fl=lab[F[:,0]];o=np.argsort(-c);main=o[0];bl=list(o[1:7])
bl.sort(key=lambda j:(P[lab==j][:,1].mean()<0,-P[lab==j][:,2].mean()));print('blades',[(int(c[j]),P[lab==j].mean(0).round(3).tolist()) for j in bl])
def cut(m):
    f=FV[m];us,g=np.unique(f,return_inverse=True);return V[us],g.reshape(-1,3).astype(np.int32),FT[m]
np.savez('/tmp/w-boy5/full.npz',V=V,T=T,FV=FV,FT=FT);R={}
for i,j in enumerate(bl):v,f,t=cut(fl==j);R['P%d'%i]=game(v.astype(float)).astype(np.float32);R['F%d'%i]=f;R['T%d'%i]=t
np.savez('/tmp/w-boy5/bl.npz',**R);v,f,t=cut(fl==main);np.savez('/tmp/w-boy5/m.npz',V=v,T=T,FV=f,FT=t);print('body',v.shape,f.shape)
