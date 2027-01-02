from lib import *
import sys
def load(f='/tmp/w-raven5/st2.npz'):
    d=np.load(f);return d['P'].astype(float),d['F'],d['C'].astype(float),d['l'].astype(int),d['uv'],[str(x) for x in d['names']]
T=np.load('/tmp/w-raven5/m.npz')['T'].astype(float);tx=np.asarray(Image.open('/mnt/user-data/uploads/1fa75989-image.jpg').convert('RGB'))/255.
def mkcol(F,C,uv):
    def col(it,b):
        o=(C[F[it]]*b[:,:,None]).sum(1);k=uv[it,0]>=0;t=(T[uv[it[k]]]*b[k][:,:,None]).sum(1);o[k]=tx[((1-t[:,1])*tx.shape[0]).astype(int).clip(0,tx.shape[0]-1),(t[:,0]*tx.shape[0]).astype(int).clip(0,tx.shape[0]-1)];return o
    return col
if __name__=='__main__':
    P,F,C,l,uv,nm=load();col=mkcol(F,C,uv);M=rmi(P,F)
    V=[(0,0,(0,.27,.88),.42),(60,10,(0,.27,.88),.42),(180,0,(0,.27,.88),.42),(-45,0,(0,.27,.88),.42),(0,0,(0,-.27,.88),.42),(-60,10,(0,-.27,.88),.42),(180,0,(0,-.27,.88),.42),(45,0,(0,-.27,.88),.42),(0,0,(0,0,1.33),.45),(0,-25,(0,0,1.25),.45),(0,0,(0,.0,.62),.6),(150,-25,(0,0,.6),.8)]
    L=[shot(M,None,col,np.radians(y),np.radians(p),c=c,h=h,W=500,H=560) for y,p,c,h in V];o=Image.new('RGB',(2000,1680));[o.paste(i,(k%4*500,k//4*560)) for k,i in enumerate(L)];o.save('/tmp/w-raven5/look.jpg',quality=92)
