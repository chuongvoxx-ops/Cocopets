"""stage 4: the light model laid flat anew (two sheets), each part with the sharpness it deserves"""
from lib import *
import xatlas, time, sys
d=np.load('/tmp/w-boy5/low.npz');P,F,l,nm=d['P'].astype(float),d['F'].astype(np.int64),d['l'].astype(int),[str(x) for x in d['names']];I={k:i for i,k in enumerate(nm)}
NP=int(sys.argv[3]) if len(sys.argv)>3 else 1;HAL=np.zeros(len(F),bool);FH=F[HAL];F=F[~HAL];LC=np.load('/tmp/w-boy5/low.npz')['C']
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
G={'head':1.2,'orn':1.2,'wing':.80,'wing1':.80,'wing2':.80,'pony':.85,'bow':1.,'lockR':1.,'lockL':1.,'scarf':1.,'trunk':1.15,'pauR':1.05,'pauL':1.05,'sctR':.62,'sctL':.62,'farmR':1.1,'farmL':1.1,'handR':1.15,'handL':1.15,'legR':.9,'legL':.9,'skirt':.92,'blR':.95,'blL':.95,'slvR':.7,'slvL':.7,'eupR':.4,'eupL':.4,'efoR':.4,'efoL':.4,'wrR':.4,'wrL':.4,'wfR':.4,'wfL':.4,'neck':.7}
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
# ---- charts of our own: few and large. Faces gather round seeds by how alike their calmed normals are and how near they lie
import heapq, igl
from shapely.geometry import Polygon
from scipy.sparse import coo_matrix
AF=m.mesh.area_faces;adj=m.mesh.face_adjacency;EL=np.linalg.norm(c[adj[:,0]]-c[adj[:,1]],axis=1);n_=len(F)
W=coo_matrix((np.ones(2*len(adj)),(np.r_[adj[:,0],adj[:,1]],np.r_[adj[:,1],adj[:,0]])),(n_,)*2).tocsr()
ns=fn*AF[:,None];base=ns.copy()
for _ in range(10):ns=(ns+W@ns)/2+base*.15
ns/=np.linalg.norm(ns,axis=1)[:,None]+1e-20
nb=[[] for _ in range(n_)]
for (i,j),e in zip(adj.tolist(),EL.tolist()):nb[i].append((j,e));nb[j].append((i,e))
NS=int(sys.argv[2]);wgt=AF*sc**2;rng=np.random.default_rng(5);p_=wgt/wgt.sum()
# seeds spread by the room a place gets
seed=[int(rng.choice(n_,p=p_))];X6=np.c_[c*sc[:,None]*1.0,ns*.10];dm=np.linalg.norm(X6-X6[seed[0]],axis=1)
for _ in range(NS-1):q=int(np.argmax(dm*wgt**.15));seed.append(q);dm=np.minimum(dm,np.linalg.norm(X6-X6[q],axis=1))
lab=None
for it in range(5):
    own=np.full(n_,-1);Hh=[];NC=ns[seed].copy();sd=np.array(seed)
    for k,q in enumerate(seed):Hh.append((0.,q,k))
    heapq.heapify(Hh);nl=ns.tolist();Nl=NC.tolist();sl=sc.tolist();ol=own.tolist()
    while Hh:
        d_,q,k=heapq.heappop(Hh)
        if ol[q]>=0:continue
        ol[q]=k;a_=Nl[k];s0=sl[q]
        for j,e in nb[q]:
            if ol[j]<0 and (sl[j]==s0 or (sl[j]<2 and s0<2)):
                x=nl[j];dt=1-(x[0]*a_[0]+x[1]*a_[1]+x[2]*a_[2]);heapq.heappush(Hh,(d_+e*s0*(1+(0 if dt<.25 else (dt-.25)*14))+(.05 if dt>.95 else 0),j,k))
    own=np.array(ol);left=own<0
    if left.any():   # what no seed reached: a chart of its own, each piece
        from scipy.sparse.csgraph import connected_components
        g=(W.multiply(sc[:,None]==0)) if False else None;aa=adj[left[adj[:,0]]&left[adj[:,1]]&((sc[adj[:,0]]>2)==(sc[adj[:,1]]>2))];k_,cc=connected_components(coo_matrix((np.ones(len(aa)),(aa[:,0],aa[:,1])),(n_,)*2),False);u_,i_=np.unique(cc[left],return_inverse=True);own[left]=own.max()+1+i_
    nk=own.max()+1;NN=np.stack([np.bincount(own,ns[:,j]*AF,nk) for j in range(3)],1);NN/=np.linalg.norm(NN,axis=1)[:,None]+1e-20
    if it<4:
        # the new seed: the face nearest the chart's middle in place and in normal
        CC=np.stack([np.bincount(own,c[:,j]*AF,nk)/np.maximum(1e-12,np.bincount(own,AF,nk)) for j in range(3)],1);cost=np.linalg.norm(c-CC[own],axis=1)*sc+.05*(1-(ns*NN[own]).sum(1));o=np.lexsort((cost,own));fi=np.unique(own[o],return_index=True)[1];seed=o[fi].tolist()
print('charts grown',nk)
uvF=np.zeros((n_,3,2));stats=[0,0,0];done=[]
def flat(fs,depth=0):
    f=F[fs];us,g=np.unique(f,return_inverse=True);g=g.reshape(-1,3).astype(np.int64);p=P[us]
    # one piece, one rim
    bl=igl.boundary_loop_all(g) if hasattr(igl,'boundary_loop_all') else None
    def split():
        if depth<0:done.extend([None,None]);return
        stats[1]+=1
        if len(fs)<3:
            for q in fs:done.append(single(q))
            return
        x=c[fs]-c[fs].mean(0);x=np.c_[x/ (x.std()+1e-9),ns[fs]*1.2];ax=np.linalg.svd(x-x.mean(0),full_matrices=False)[2][0];t=(x-x.mean(0))@ax;k=t>np.median(t)
        for part in(fs[k],fs[~k]):
            if not len(part):continue
            w=W[part][:,part];from_=__import__('scipy.sparse.csgraph',fromlist=['x']).connected_components(w,False);
            for j in range(from_[0]):flat(part[from_[1]==j],depth+1)
    if len(fs)==1:done.append(single(fs[0]));return
    chi=len(us)-len(np.unique(np.sort(np.concatenate([g[:,[0,1]],g[:,[1,2]],g[:,[2,0]]]),1),axis=0))+len(g)
    b_=igl.boundary_loop(g)
    if chi!=1 or len(b_)<3:return split()
    i0=b_[0];i1=b_[np.argmax(np.linalg.norm(p[b_]-p[i0],axis=1))]
    try:
        r=igl.lscm(p,g,np.array([i0,i1],dtype=np.int64),np.array([[0.,0],[1.,0]]));u=[x for x in (r if isinstance(r,tuple) else (r,)) if getattr(x,'ndim',0)==2 and x.shape==(len(p),2)][0]
    except Exception as e:return split()
    q=u[g];ar=.5*((q[:,1,0]-q[:,0,0])*(q[:,2,1]-q[:,0,1])-(q[:,1,1]-q[:,0,1])*(q[:,2,0]-q[:,0,0]))
    if np.median(ar)<0:u=u*np.array([1.,-1.]);ar=-ar
    a3_=AF[fs];k=np.sqrt(a3_.sum()/max(1e-20,abs(ar).sum()));ra=ar*k*k/np.maximum(a3_,1e-14);big=a3_>a3_.sum()*.0004
    bad=(ar<=0).sum()
    if not np.isfinite(u).all() or a3_[ar<=0].sum()>a3_.sum()*.004 or (len(fs)>6 and np.percentile(ra[big] if big.any() else ra,4)<.22) :return split()
    if len(b_)>3 and not Polygon(u[b_]).is_valid:
        z=Polygon(u[b_]).buffer(0)
        if abs(z.area-abs(ar).sum())>abs(ar).sum()*.01:return split()
    stats[0]+=1;done.append((fs,us,g,u*k*(sc[fs]*a3_).sum()/max(1e-20,a3_.sum())))
def single(q):
    stats[2]+=1;p=P[F[q]];e=p[1]-p[0];L=np.linalg.norm(e)+1e-12;e=e/L;v=p[2]-p[0];x=v@e;y=np.linalg.norm(v-e*x);return (np.array([q]),F[q],np.array([[0,1,2]]),np.array([[0,0],[L,0],[x,y]])*sc[q])
for k in range(nk):
    fs=np.where(own==k)[0]
    if not len(fs):continue
    from scipy.sparse.csgraph import connected_components
    w=W[fs][:,fs];n2,c2=connected_components(w,False)
    for j in range(n2):flat(fs[c2==j])
print('laid flat',stats,len(done))
# what is left alone joins a neighbour, when the two lie flat together
for rnd_ in range(6):
    own=np.full(n_,-1)
    for i,x in enumerate(done):own[x[0]]=i
    size=np.array([len(x[0]) for x in done]);dead=set();new=[];busy=set();lim=[2,4,8,14,20,30][rnd_];joined=0
    for i in np.argsort(size):
        if size[i]>lim:break
        if i in dead or i in busy:continue
        cand={}
        for q in done[i][0]:
            for j,e in nb[q]:
                o=own[j]
                if o!=i and o not in dead and o not in busy and (sc[j]>2)==(sc[q]>2):cand[o]=cand.get(o,0)+1
        for o in sorted(cand,key=lambda o:-cand[o])[:3]:
            keep=done;st_=stats[:];done=[];fs=np.concatenate([keep[o][0],keep[i][0]]);flat_once=flat(fs,-99);r=done;done=keep
            if len(r)==1:dead|={i,o};new.append(r[0]);busy.add(o);joined+=1;break
            stats=st_
    done=[x for i,x in enumerate(done) if i not in dead]+new;print('  joined',joined,'now',len(done))
    if not joined and rnd_>3:break

# ---- packed by looking: each island as a picture of itself, laid as low as it goes, the largest first
import cv2
G_=512;TPU=float(sys.argv[1]);cell=TPU/1024*G_   # cells a unit
def mask(u,g):
    w,h_=np.ceil(u.max(0)).astype(int)+1;k=8;M_=np.zeros((h_+1,w+1),np.uint8)
    im=np.zeros(((h_+1)*k,(w+1)*k),np.uint8);cv2.fillPoly(im,[np.round(t*k).astype(np.int32) for t in u[g]],255);M_=(im.reshape(h_+1,k,w+1,k).max((1,3))>0).astype(np.uint8);return M_
occ=[np.zeros((G_,G_),np.uint8) for _ in range(NP)];place=[];
if NP>1:occ[1][G_-11:,G_-52:]=1   # (the halo's colours: st7)
order=np.argsort([-np.ptp(x[3],0).max()*1. for x in done]);t=time.time();fail=0
K3=np.ones((3,3),np.uint8)
for i in order:
    fs,us,g,u=done[i];bst=None
    for page in range(NP):
        for a_ in(0,45,90,135,20,65,110,155) if len(fs)>3 else (0,90):
            r_=np.radians(a_);q=u@np.array([[np.cos(r_),-np.sin(r_)],[np.sin(r_),np.cos(r_)]]);q=(q-q.min(0))*cell+.5;M_=mask(q,g);hh,ww=M_.shape
            if hh>G_ or ww>G_:continue
            o=cv2.dilate(occ[page],K3);r=cv2.matchTemplate(o.astype(np.float32),M_.astype(np.float32),cv2.TM_CCORR);ys,xs=np.where(r<.5)
            if not len(ys):continue
            sc_=(ys+hh)*1.0+(xs+ww)*.02;k=np.argmin(sc_);v=sc_[k]+page*10000
            if bst is None or v<bst[0]:bst=(v,page,xs[k],ys[k],q,M_)
        if bst:break
    if not bst:fail+=1;place.append((i,0,np.zeros_like(u)));continue
    _,page,x,y,q,M_=bst;occ[page][y:y+M_.shape[0],x:x+M_.shape[1]]|=M_;place.append((i,page,(q+[x,y])/G_))
print('packed in',round(time.time()-t),'s, left over',fail,'full',[round(float(o.mean()),2) for o in occ],'height',[int(np.where(o.any(1))[0].max())+1 if o.any() else 0 for o in occ])
assert fail==0,'%d islands found no place: lower TPU'%fail
np.savez('/tmp/w-boy5/face.npz',sc=sc,op=op)
VV=[];UU=[];FF=[];PG=[];k=0
for i,page,u in place:
    fs,us,g,_=done[i];VV.append(us);UU.append(u);FF.append(g+k);PG.append(np.full(len(us),page));k+=len(us)
vi=np.concatenate(VV);uv=np.concatenate(UU);f=np.concatenate(FF);pg=np.concatenate(PG);
# a triangle that stands alone takes its colour from the edge it shares with a whole island (alone it is smaller than a dot of the sheet)
own=np.full(n_,-1);col_={};k=0
for i,page,u in place:
    fs,us,g,_=done[i]
    for q,t in zip(fs,g):own[q]=i;col_[int(q)]=[(int(us[t[j]]),u[t[j]],page) for j in range(3)]
mend=0;fo=np.concatenate([done[i][0] for i,_,_ in place])
size=np.array([len(x[0]) for x in done]);nbF=[[] for _ in range(n_)]
for (i,j) in adj.tolist():nbF[i].append(j);nbF[j].append(i)
VI=vi.tolist();UVl=uv.tolist();PGl=pg.tolist()
for r_,q in enumerate(fo):
    if size[own[q]]>3 or AF[q]>6e-5:continue
    c_=[j for j in nbF[q] if size[own[j]]>8 and abs(sc[j]-sc[q])<3]
    if not c_:continue
    d_={a:(b,pp) for a,b,pp in col_[int(c_[0])]};sh=[v for v in F[q] if int(v) in d_]
    if len(sh)<2:continue
    md=(np.array(d_[int(sh[0])][0])+np.array(d_[int(sh[1])][0]))/2;pp=d_[int(sh[0])][1];new=[]
    for v in VI_f if False else [VI[x] for x in f[r_]]:
        b=d_[v][0] if v in d_ else md;VI.append(v);UVl.append([float(b[0]),float(b[1])]);PGl.append(pp);new.append(len(VI)-1)
    f[r_]=new;mend+=1
vi=np.array(VI);uv=np.array(UVl);pg=np.array(PGl);us_,f=np.unique(f,return_inverse=True);f=f.reshape(-1,3);vi,uv,pg=vi[us_],uv[us_],pg[us_];print('alone, given to a neighbour',mend)
print('points',len(vi),'triangles',len(f),'sheets',np.bincount(pg))
np.savez('/tmp/w-boy5/uvd.npz',vi=vi,uv=uv,f=f,pg=pg,W=1024,H=1024)
q=uv[f];print('covered',(.5*abs((q[:,1,0]-q[:,0,0])*(q[:,2,1]-q[:,0,1])-(q[:,1,1]-q[:,0,1])*(q[:,2,0]-q[:,0,0]))).sum().round(3),'of',NP,'; chart sizes',np.percentile([len(x[0]) for x in done],[10,25,50,75,90,99]), 'small ones',sum(len(x[0])<4 for x in done),'their area',round(sum(AF[x[0]].sum() for x in done if len(x[0])<4),3))
sm=[x[0][0] for x in done if len(x[0])==1];print({nm[i]:int(c_) for i,c_ in zip(*np.unique(fl[sm],return_counts=True))});deg=m.mesh.area_faces[sm];print('area of singles',np.percentile(deg,[10,50,90]))
