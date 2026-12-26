import sys,struct,json,numpy as np
from PIL import Image,ImageDraw
raw,out,cols,Z,ox,oy,cj,bg=sys.argv[1:]; cols=int(cols); Z=float(Z); ox=float(ox); oy=float(oy); cells=json.loads(cj)
F=open(raw,'rb'); G=Image.open(bg).convert('RGB') if bg!='-' else None; ims=[]
for i,c in enumerate(cells):
    W,H=struct.unpack('ii',F.read(8)); a=np.frombuffer(F.read(W*H*16),np.float32).reshape(H,W,4); nh,=struct.unpack('i',F.read(4)); F.read(nh*28); z=c.get('z',Z)
    if G: s=max(W/G.width,H/G.height,z/95); b=np.asarray(G.resize((int(G.width*s)+1,int(G.height*s)+1),Image.LANCZOS).crop((0,0,W,H)),np.float32)/255
    else: b=np.ones((H,W,3),np.float32)*np.array([.16,.23,.25])
    yy,xx=np.mgrid[0:H,0:W]; X,Y=W*ox,H*oy
    if 'pic' not in c:
        d=np.hypot((xx-X-.12*z)/(1.75*z),(yy-Y-.02*z)/(1.25*z)); k=np.clip(1-d,0,1); k=(1-(1-np.minimum(1,k*2.0))**2)*.66; b=b*(1-k[...,None])+np.array([4,14,18])/255*k[...,None]
    b=b*(1-a[...,3:])+a[...,:3]
    if not c.get('raw'):
        dk=.13; b=b*(1-dk)+np.array([4,12,26])/255*dk; m=b@np.array([.3,.59,.11]); b=m[...,None]+(b-m[...,None])*np.array([.9,.9,.86]); b=b*np.array([1.02,.985,.90])+np.array([0,0,.016])
    im=Image.fromarray((np.clip(b,0,1)*255).astype(np.uint8)); ImageDraw.Draw(im).text((8,6),c.get('label',''),fill=(255,255,255)); ims.append(im)
W=max(m.width for m in ims);H=max(m.height for m in ims);n=len(ims);cols=min(cols,n);rows=(n+cols-1)//cols;S=Image.new('RGB',(cols*W,rows*H))
for i,m in enumerate(ims): S.paste(m,(i%cols*W,i//cols*H))
S.save(out,quality=88)
