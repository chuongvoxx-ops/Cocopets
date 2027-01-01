"""stage 4: the light model laid flat anew (two sheets), each part with the sharpness it deserves"""
from lib import *
import xatlas, time, sys
d=np.load('/tmp/w-tripo/low.npz');P,F,l,nm=d['P'].astype(float),d['F'].astype(np.int64),d['l'].astype(int),[str(x) for x in d['names']];I={k:i for i,k in enumerate(nm)}
m=rmi(P,F);fn=m.mesh.face_normals;c=m.mesh.triangles_center;fl=l[F[:,0]]
# how open each face lies
S=48;i=np.arange(S)+.5;ph=i*2.399963;r=np.sqrt(i/S);D0=np.stack([r*np.cos(ph),r*np.sin(ph),np.sqrt(1-i/S)],1);up=np.where(np.abs(fn[:,2:])<.9,[[0,0,1.]],[[1.,0,0]]);T=np.cross(up,fn);T/=np.linalg.norm(T,axis=1)[:,None];B=np.cross(fn,T);op=np.zeros(len(F))
for q in D0:op+=~m.intersects_any(c+fn*1e-3,T*q[0]+B*q[1]+fn*q[2])
op/=S
from scipy.sparse import coo_matrix
def calm(v,n):   # a value spread over its neighbours
    a=m.mesh.face_adjacency;W=coo_matrix((np.ones(2*len(a)),(np.r_[a[:,0],a[:,1]],np.r_[a[:,1],a[:,0]])),(len(F),)*2).tocsr();dg=np.asarray(W.sum(1)).ravel()+1
    for _ in range(n):v=(v+W@v)/dg
    return v
op0=op;op=calm(op,14);hid=op<.05;print('hidden',hid.sum(),'area',m.mesh.area_faces[hid].sum().round(3),'of',m.mesh.area_faces.sum().round(3))
G={'head':1.25,'deco':1.15,'pony':1.0,'bow':1.,'lockR':1.1,'lockL':1.1,'scarf':1.,'trunk':1.15,'mantR':.95,'mantL':.95,'uarmR':.9,'skinL':.9,'farmR':1.15,'farmL':1.15,'handR':1.15,'fistL':1.15,'legR':.95,'legL':.95,'skirt':.84,'blR':1.0,'blL':1.0,'skinR':.5}
sc=np.array([G.get(k,1) for k in nm])[fl]
# her face: the skin and eyes in front
face=(fl==I['head'])&(c[:,0]>.045)&(c[:,2]>1.215)&(c[:,2]<1.415)&(np.abs(c[:,1])<.125)&(fn[:,0]>.05);sc[face]=3.0
inner=(fl==I['skirt'])&(op<.18);sc[inner]*=.7;sc[hid]=.25
# islands of one sharpness: a face that stands alone takes its neighbours'
adj=m.mesh.face_adjacency
for _ in range(40):
    v=np.stack([sc[adj[:,0]],sc[adj[:,1]]],1);cnt=np.zeros(len(F));best=np.zeros(len(F))
    df=v[:,0]!=v[:,1];np.add.at(cnt,adj[:,0],df);np.add.at(cnt,adj[:,1],df);o=np.zeros(len(F));o[adj[:,0]]=v[:,1];o[adj[:,1]]=np.where(df,v[:,0],o[adj[:,1]]);k=(cnt>=2)&(o>0);sc[k]=o[k]
vals=np.unique(sc);print('sharpness',{float(v):int((sc==v).sum()) for v in vals})
A=xatlas.Atlas();ids=[]
for v in vals:
    f=F[sc==v];us,g=np.unique(f,return_inverse=True);g=g.reshape(-1,3);A.add_mesh((P[us]*v).astype(np.float32),g.astype(np.uint32));ids.append((us,np.where(sc==v)[0]))
co=xatlas.ChartOptions();co.max_cost=float(sys.argv[2]);co.normal_deviation_weight=float(sys.argv[3]);co.roundness_weight=.01;co.straightness_weight=2.;co.normal_seam_weight=float(sys.argv[4]);co.max_iterations=int(sys.argv[5])
po=xatlas.PackOptions();po.resolution=1024;po.padding=3;po.bilinear=True;po.texels_per_unit=float(sys.argv[1]) if len(sys.argv)>1 else 330.;po.bruteForce=False;po.rotate_charts=True
t=time.time();A.generate(co,po);print('charts',A.chart_count,'sheets',A.atlas_count,A.width,A.height,'use',[round(A.get_utilization(i),2) for i in range(A.atlas_count)],round(time.time()-t),'s')
np.savez('/tmp/w-tripo/face.npz',sc=sc,op=op)
out=[];k=0;VV=[];UU=[];FF=[];PG=[]
for j,(us,fi) in enumerate(ids):
    mp,ix,u=A.get_mesh(j);at=None
    VV.append(us[mp]);UU.append(u);FF.append(ix.astype(np.int64)+k);k+=len(mp)
vi=np.concatenate(VV);uv=np.concatenate(UU);f=np.concatenate(FF);cc=[A.get_mesh_chart_count(j) for j in range(len(ids))];print('charts by sharpness',{float(v):int(c_) for v,c_ in zip(vals,cc)});print('points',len(vi),'triangles',len(f),uv.min(0),uv.max(0))
# which sheet: asked of the charts
pg=np.zeros(len(vi),int)
try:
    k=0
    for j in range(len(ids)):
        at=A.get_mesh_vertex_assignment(j);a=at[0] if isinstance(at,tuple) else at;pg[k:k+len(a)]=a;k+=len(a)
except Exception as e:print('no assignment',e)
pg=np.where((pg<0)|(pg>9),0,pg).astype(int);print('sheets',np.bincount(pg));np.savez('/tmp/w-tripo/uvd.npz',vi=vi,uv=uv,f=f,pg=pg,W=A.width,H=A.height)
