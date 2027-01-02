from lib import *
import sys,old5
def load(f='/tmp/w-goon/st2.npz'):
    d=np.load(f);return d['P'].astype(float),d['F'],d['C'].astype(float),d['l'].astype(int),d['uv'],[str(x) for x in d['names']]
T=np.load('/tmp/w-goon/m.npz')['T'].astype(float);tx=np.asarray(Image.open('/mnt/user-data/uploads/f9c9d5f7-image.jpg').convert('RGB'))/255.
def mkcol(F,C,uv):
    def col(it,b):
        o=(C[F[it]]*b[:,:,None]).sum(1);k=uv[it,0]>=0;t=(T[uv[it[k]]]*b[k][:,:,None]).sum(1);o[k]=tx[((1-t[:,1])*tx.shape[0]).astype(int).clip(0,tx.shape[0]-1),(t[:,0]*tx.shape[0]).astype(int).clip(0,tx.shape[0]-1)];return o
    return col
def lance(P,F,C,uv):
    D=old5.clips();l=old5.body(part='lance');x,y,z,w=D['rest']['13'];R=np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]]);return np.concatenate([P,l['P']@R.T+D['at'][13]]),np.concatenate([F,l['F']+len(P)]),np.concatenate([C,l['C']]),np.concatenate([uv,np.full((len(l['F']),3),-1)])
V0=[(0,0,(0,0,.95),2.0),(180,0,(0,0,.95),2.0),(90,0,(0,0,.95),2.0),(40,0,(0,0,.95),2.0),(0,0,(0,.24,1.02),.45),(60,10,(.1,.28,1.02),.45),(150,10,(0,.24,1.02),.45),(0,-60,(.1,.28,1.0),.45),(0,0,(0,-.24,1.02),.45),(-60,10,(.1,-.28,1.0),.45),(-150,10,(0,-.24,1.02),.45),(0,60,(.1,-.28,1.0),.45)]
if __name__=='__main__':
    P,F,C,l,uv,nm=load(sys.argv[1] if len(sys.argv)>1 else '/tmp/w-goon/st2.npz');P,F,C,uv=lance(P,F,C,uv);col=mkcol(F,C,uv);M=rmi(P,F);L=[shot(M,None,col,np.radians(y),np.radians(p),c=c,h=h,W=560,H=600) for y,p,c,h in V0]
    o=Image.new('RGB',(2240,1800));[o.paste(i,(k%4*560,k//4*600)) for k,i in enumerate(L)];o.save('/tmp/w-goon/look.jpg',quality=92)
