from lib import *
import fast_simplification as fs
V,T,FV,FT=tripo();G=game(V)
u,ix,w=np.unique(np.round(V*1e6).astype(np.int64),axis=0,return_index=True,return_inverse=True);w=w.ravel();P=G[ix];F=w[FV]
tc=texcol(T,FT)
# colour per welded point
C=np.zeros((len(P),3));tx=np.asarray(Image.open('/mnt/user-data/uploads/1fa75989-image.jpg').convert('RGB'))/255.;n=2048
for k in range(3):
    t=T[FT[:,k]];C[F[:,k]]=tx[((1-t[:,1])*n).astype(int).clip(0,n-1),(t[:,0]*n).astype(int).clip(0,n-1)]
np.savez('/tmp/w-raven5/hi.npz',P=P.astype(np.float32),F=F.astype(np.int32),C=C.astype(np.float32))
p,f=fs.simplify(P.astype(np.float32),F.astype(np.int32),target_count=170000)
from scipy.spatial import cKDTree
d,i=cKDTree(P).query(p);print(p.shape,f.shape,d.max());np.savez('/tmp/w-raven5/mid.npz',P=p.astype(float),F=f,C=C[i])
