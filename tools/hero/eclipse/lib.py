import numpy as np, json, base64, re
from PIL import Image
import trimesh
from trimesh.ray.ray_pyembree import RayMeshIntersector
R='/home/claude/wt-relics/src/js/'
def v2():
    s=open(R+'31y0-hero-model.js').read(); return json.loads(s[s.index('{"k"'):s.rindex('}')+1])
def unpack(M):
    b=base64.b64decode(M['d']);n=M['n'];o=0;r={}
    def take(t,k):
        nonlocal o
        a=np.frombuffer(b,t,k,o);o+=a.nbytes;return a
    f=lambda a,l,h:np.array(l)+(np.array(h)-np.array(l))*a/65535
    r['P']=f(take('<u2',n*3).reshape(n,3),M['lo'],M['hi']);r['U']=f(take('<u2',n*2).reshape(n,2),M['ul'],M['uh']);r['I']=take('<u2',M['t']*3).reshape(-1,3).astype(int)
    r['N']=take('i1',n*3).reshape(n,3)/127;r['C']=take('u1',n*3).reshape(n,3)/255;r['Q']=take('u1',n*2).reshape(n,2).astype(int);r['W']=take('u1',n)/255;r['O']=take('u1',n)/255;r['K']=take('u1',n);return r
def a3():
    s=open(R+'31y0b-hero-a3.js').read(); return unpack(json.loads(s[s.index('{"body"'):s.rindex('}')+1])['body'])
def shot(V,F,col,yaw=0,pitch=0,c=(0,0,.85),h=1.9,W=700,H=900,rim=True):
    """game space: x ahead, y right side, z up. yaw 0: seen from the front (from +x). col: fn(tri,bary)->rgb 0..1 or face colours"""
    m=V if isinstance(V,RayMeshIntersector) else RayMeshIntersector(trimesh.Trimesh(V,F,process=False))
    T=m.mesh.triangles;cy,sy=np.cos(yaw),np.sin(yaw);cp,sp=np.cos(pitch),np.sin(pitch)
    d=-np.array([cp*cy,cp*sy,sp]);rt=np.array([-sy,cy,0.]);up=np.cross(-d,rt);rt=-rt
    rt2=rt
    k=h/H;x,y=np.meshgrid((np.arange(W)+.5-W/2)*k,(H/2-np.arange(H)-.5)*k);o=np.array(c)+x.reshape(-1,1)*rt2+y.reshape(-1,1)*up-d*4
    loc,ir,it=m.intersects_location(o,np.tile(d,(len(o),1)),multiple_hits=False)
    im=np.full((H*W,3),.16)
    if len(ir):
        b=trimesh.triangles.points_to_barycentric(T[it],loc);b=np.nan_to_num(b,nan=1/3);n=m.mesh.face_normals[it];nv=np.abs(n@-d);l=np.array([.5,-.3,.8]);l/=np.linalg.norm(l);s=.45+.35*np.clip(n@l,0,1)+.25*nv
        cc=col(it,b) if callable(col) else col[it];im[ir]=np.clip(cc**.72*s[:,None]*1.1,0,1)
    return Image.fromarray((im.reshape(H,W,3)*255).astype(np.uint8))
def row(L):
    w=sum(i.width for i in L);o=Image.new('RGB',(w,max(i.height for i in L)));x=0
    for i in L:o.paste(i,(x,0));x+=i.width
    return o
def rmi(V,F):return RayMeshIntersector(trimesh.Trimesh(V,F,process=False))
def tripo():
    d=np.load('/tmp/w-raven5/m.npz');V=d['V'].astype(float);return V,d['T'].astype(float),d['FV'],d['FT']
def texcol(T,FT,img=None):
    tx=np.asarray(Image.open('/mnt/user-data/uploads/1fa75989-image.jpg').convert('RGB'))/255. if img is None else img;n=tx.shape[0]
    def f(it,b):
        t=(T[FT[it]]*b[:,:,None]).sum(1);return tx[((1-t[:,1])*n).astype(int).clip(0,n-1),(t[:,0]*n).astype(int).clip(0,n-1)]
    return f
from PIL import ImageDraw
def grid(im,yaw,c,h,step=.1):
    """lines every step, labelled, for a picture of shot() with pitch 0"""
    W,H=im.size;k=h/H;d=ImageDraw.Draw(im);cy,sy=np.cos(yaw),np.sin(yaw);rt=np.array([sy,-cy]);r0=rt@np.array(c[:2]);zs=np.arange(np.ceil((c[2]-h/2)/step)*step,c[2]+h/2,step)
    for z in zs:
        y=(c[2]+h/2-z)/k;d.line([(0,y),(W,y)],fill=(255,255,0) if abs(round(z/step)%5)<.01 else (90,90,60),width=1);d.text((2,y-10),'%.2f'%z,fill=(255,255,255))
    w=W*k/2
    for u in np.arange(np.ceil((r0-w)/step)*step,r0+w,step):
        x=(u-r0)/k+W/2;d.line([(x,0),(x,H)],fill=(0,255,255) if abs(u)<1e-6 else (60,90,90),width=1);d.text((x+2,2),'%.2f'%u,fill=(255,255,255))
    return im
S0=1.734*1.065   # (her eyes as high as the other looks')
def game(V):return np.c_[V[:,2],-V[:,0],V[:,1]]*S0
